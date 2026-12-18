const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const bcrypt = require('bcrypt');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const FinanceModel = require('../../models/FinanceModel');
const SellerModel = require('../../models/SellerModel');
const UserModel = require('../../models/UserModel');
const { uploadFile } = require('../../services/storageService');
const { getWilayahName } = require('../../services/wilayahService');

const otpResendCooldowns = new Map();

function generateUsername(email) {
  const base = email.split('@')[0];
  const rand = Math.floor(100 + Math.random() * 900);
  return `${base}_${rand}`;
}

async function registerSellerForum(req, res) {
  try {
    const {
      email, name, businessName, phone, storeName, storeAddress,
      provinsi_id, kota_id, kecamatan_id, kelurahan_id,
      latitude, longitude, is_delivery_available, delivery_fee,
      password, username, pin, bankCode, accountHolderName, accountNumber,
    } = req.body;

    if (
      !email || !name || !businessName || !phone || !storeName || !storeAddress ||
      !provinsi_id || !kota_id || !kecamatan_id || !kelurahan_id ||
      !latitude || !longitude || typeof is_delivery_available === 'undefined' || !req.file || !password
    ) {
      return res.status(400).json({ error: 'Semua field wajib diisi termasuk gambar, koordinat, dan password.' });
    }

    const isDelivery = String(is_delivery_available).toLowerCase() === 'true';
    if (isDelivery && (delivery_fee === undefined || delivery_fee === '')) {
      return res.status(400).json({ error: 'delivery_fee wajib diisi jika pengiriman tersedia.' });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return res.status(400).json({ error: 'Koordinat tidak valid.' });

    if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });

    let hashedPin = null;
    if (pin) {
      if (pin.toString().length < 4 || pin.toString().length > 6) {
        return res.status(400).json({ error: 'PIN harus 4-6 digit.' });
      }
      hashedPin = await bcrypt.hash(pin.toString(), 12);
    }

    const [provinsi, kabupaten, kecamatan, kelurahan] = await Promise.all([
      getWilayahName('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json', provinsi_id),
      getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provinsi_id}.json`, kota_id),
      getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${kota_id}.json`, kecamatan_id),
      getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${kecamatan_id}.json`, kelurahan_id),
    ]);
    if (!provinsi || !kabupaten || !kecamatan || !kelurahan) {
      return res.status(400).json({ error: 'Data wilayah tidak valid.' });
    }

    if (await SellerModel.findByEmail(email, ['email'])) {
      return res.status(400).json({ error: 'Email sudah terdaftar sebagai seller.' });
    }
    if (await UserModel.findByEmail(email, ['id'])) {
      return res.status(400).json({ error: 'Email sudah digunakan. Silakan gunakan email lain.' });
    }

    const fileExt = path.extname(req.file.originalname);
    const bucketPath = `store-photos/${email.replace(/[@.]/g, '_')}/store_${uuidv4()}${fileExt}`;
    const storeBuffer = await sharp(req.file.buffer).webp({ quality: 80 }).toBuffer();
    const storeImageUrl = await uploadFile({
      bucket: 'store-photos',
      filePath: bucketPath,
      buffer: storeBuffer,
      contentType: 'image/webp',
    });

    const defaultImagePath = path.join(__dirname, '..', '..', 'routes', 'assets', 'user.png');
    const avatarBuffer = await sharp(defaultImagePath).resize(256, 256).webp({ quality: 80 }).toBuffer();
    const avatarUrl = await uploadFile({
      bucket: 'avatars',
      filePath: `avatar_default_${Date.now()}.webp`,
      buffer: avatarBuffer,
      contentType: 'image/webp',
    });

    const hashedPassword = await bcrypt.hash(password, 10);
    const finalUsername = username?.trim() ? username.trim() : generateUsername(email);
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const newSeller = await SellerModel.create({
      email,
      name,
      business_name: businessName,
      phone,
      store_name: storeName,
      store_address: storeAddress,
      provinsi,
      kabupaten,
      kecamatan,
      kelurahan,
      latitude: lat,
      longitude: lng,
      is_delivery_available: isDelivery,
      delivery_fee: isDelivery ? parseFloat(delivery_fee) : null,
      store_image_url: storeImageUrl,
      role: 'seller',
    });

    await UserModel.create({
      email,
      username: finalUsername,
      password: hashedPassword,
      otp_code: otpCode,
      otp_expires_at: expiresAt,
      avatar: avatarUrl,
      verified: false,
    });

    const balancePayload: Record<string, any> = { withdrawable_balance: 0 };
    if (pin) {
      balancePayload.seller_pin_hash = hashedPin;
    }
    if (bankCode) balancePayload.bank_code = bankCode;
    if (accountHolderName) balancePayload.account_holder_name = accountHolderName;
    if (accountNumber) balancePayload.account_number = accountNumber;
    await FinanceModel.upsertSellerBalance(newSeller.id, balancePayload);

    const emailServiceUrl = process.env.SEND_SERVICE_URL || process.env.SEND_URL;
    let otpSent = false;
    if (emailServiceUrl) {
      try {
        await axios.post(`${emailServiceUrl}/send-email`, { type: 'otp', email, code: otpCode });
        otpSent = true;
      } catch (deliveryError) {
        console.error('Seller registration OTP delivery failed:', deliveryError.response?.status || deliveryError.code || 'email service error');
      }
      await axios
        .post(`${emailServiceUrl}/send-email-seller-registration`, {
          email,
          sellerData: {
            name, businessName, phone, storeName, storeAddress, provinsi, kabupaten, kecamatan, kelurahan,
            is_delivery_available: isDelivery,
            delivery_fee: isDelivery ? parseFloat(delivery_fee) : null,
            store_image_url: storeImageUrl,
            pin: pin || null,
            bankCode: bankCode || null,
            accountHolderName: accountHolderName || null,
            accountNumber: accountNumber || null,
          },
        })
        .catch(() => {});
    }

    return res.status(201).json({
      message: otpSent
        ? 'Seller berhasil didaftarkan. OTP dikirim ke email.'
        : 'Seller berhasil didaftarkan, tetapi OTP belum terkirim. Silakan kirim ulang dari halaman verifikasi.',
      otpSent,
      storeImageUrl,
      seller: newSeller,
      user: { email, username: finalUsername },
    });
  } catch (error) {
    console.error('❌ Register seller error:', error);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function resendSellerOtp(req, res) {
  const email = String(req.body?.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Email tidak valid.' });
  }
  const emailServiceUrl = process.env.SEND_SERVICE_URL || process.env.SEND_URL;
  if (!emailServiceUrl) {
    return res.status(503).json({ error: 'Layanan pengiriman OTP belum dikonfigurasi. Hubungi administrator.' });
  }

  const now = Date.now();
  if (otpResendCooldowns.size >= 5000) {
    for (const [ip, expiresAt] of otpResendCooldowns) {
      if (expiresAt <= now) otpResendCooldowns.delete(ip);
    }
  }
  const clientIp = req.socket?.remoteAddress || req.ip || 'unknown';
  if ((otpResendCooldowns.get(clientIp) || 0) > now) {
    return res.status(429).json({ error: 'Tunggu satu menit sebelum meminta OTP lagi.' });
  }
  if (otpResendCooldowns.size >= 5000 && !otpResendCooldowns.has(clientIp)) {
    return res.status(429).json({ error: 'Permintaan kirim ulang OTP sedang dibatasi. Coba kembali sebentar lagi.' });
  }
  otpResendCooldowns.set(clientIp, now + 60 * 1000);

  try {
    const user = await UserModel.findByEmail(email, ['email', 'verified']);
    if (user && !user.verified) {
      const otpCode = crypto.randomInt(100000, 1000000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await UserModel.updateByEmail(user.email, { otp_code: otpCode, otp_expires_at: expiresAt });
      await axios.post(`${emailServiceUrl}/send-email`, {
        type: 'otp',
        email: user.email,
        code: otpCode,
      });
    }

    return res.json({
      success: true,
      message: 'Jika email terdaftar dan belum diverifikasi, kode OTP baru telah dikirim.',
    });
  } catch (error) {
    console.error('Seller OTP resend failed:', error.response?.status || error.code || 'email service error');
    return res.status(502).json({ error: 'Kode OTP belum dapat dikirim. Silakan coba lagi nanti.' });
  }
}

module.exports = { registerSellerForum, resendSellerOtp };
