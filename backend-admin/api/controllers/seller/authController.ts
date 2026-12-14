const path = require('path');
const axios = require('axios');
const bcrypt = require('bcrypt');
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');
const FinanceModel = require('../../models/FinanceModel');
const FollowModel = require('../../models/FollowModel');
const ProductModel = require('../../models/ProductModel');
const SellerModel = require('../../models/SellerModel');
const UserModel = require('../../models/UserModel');
const { uploadFile } = require('../../services/storageService');
const { getWilayahName } = require('../../services/wilayahService');
const {
  clearSellerCookie,
  getBearerUserId,
  parseSellerCookie,
  parseUserCookie,
  setSellerCookie,
  setUserCookie,
} = require('../../utils/sessionHelper');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function authenticateSellerFromToken(req) {
  const authorization = req.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) return { error: 'Authentication required', status: 401 };
  let decoded;
  try {
    decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return { error: 'Invalid or expired session', status: 401 };
  }
  const user = await UserModel.findById(decoded.id, ['id', 'email', 'verified']);
  if (!user || !user.verified || !user.email) return { error: 'Seller is not allowed', status: 403 };
  const seller = await SellerModel.findByEmail(user.email, ['id', 'email']);
  if (!seller || seller.email?.toLowerCase() !== user.email.toLowerCase()) {
    return { error: 'Seller account not found', status: 403 };
  }
  return { user, seller };
}

async function sendOtp(email, code) {
  if (!process.env.SEND_SERVICE_URL) return;
  await axios.post(`${process.env.SEND_SERVICE_URL}/send-email`, { type: 'otp', email, code });
}

async function register(req, res) {
  const { email, password, username } = req.body;
  try {
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) return res.status(400).json({ error: 'Email sudah digunakan. Silakan gunakan email lain.' });

    const finalUsername = username?.trim() ? username.trim() : email.split('@')[0];
    const hashed = await bcrypt.hash(password, 10);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    let avatarPath;
    if (req.file) {
      const filename = `avatar_${Date.now()}.webp`;
      const buffer = await sharp(req.file.buffer).webp({ quality: 80 }).toBuffer();
      avatarPath = await uploadFile({ bucket: 'avatars', filePath: filename, buffer, contentType: 'image/webp' });
    } else {
      const defaultImagePath = path.join(__dirname, '..', '..', 'routes', 'assets', 'user.png');
      const filename = `avatar_default_${Date.now()}.webp`;
      const buffer = await sharp(defaultImagePath).webp({ quality: 80 }).toBuffer();
      avatarPath = await uploadFile({ bucket: 'avatars', filePath: filename, buffer, contentType: 'image/webp' });
    }

    await UserModel.create({
      email,
      username: finalUsername,
      password: hashed,
      otp_code: otp,
      otp_expires_at: expiresAt,
      verified: false,
      avatar: avatarPath,
    });

    await sendOtp(email, otp).catch((err) => console.error('❌ Gagal kirim OTP:', err.message));
    return res.status(201).json({ message: 'User dibuat. OTP dikirim ke email.' });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function verifyOtp(req, res) {
  try {
    let { email, otp, mode = 'email', googleId } = req.body;
    if (typeof email === 'object' && email !== null) {
      const nested = email;
      email = nested.email || email;
      otp = nested.otp || otp;
      mode = nested.mode || mode;
      googleId = nested.googleId || googleId;
    }
    if (mode === 'google' && !googleId) mode = 'email';
    if (mode === 'email' && (!email || !otp)) {
      return res.status(400).json({ success: false, message: 'Email dan OTP diperlukan.' });
    }

    const user = mode === 'google' ? await UserModel.findByGoogleId(googleId) : await UserModel.findByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    if (mode !== 'google') {
      const expiresMs = user.otp_expires_at ? new Date(user.otp_expires_at).getTime() : 0;
      if (user.otp_code !== otp || expiresMs <= Date.now()) {
        return res.status(400).json({ success: false, message: 'OTP salah atau kadaluarsa.' });
      }
    }

    if (mode === 'google') {
      await UserModel.updateByGoogleId(googleId, { verified: true, otp_code: null, otp_expires_at: null });
    } else {
      await UserModel.updateByEmail(email, { verified: true, otp_code: null, otp_expires_at: null });
    }

    const token = mode === 'google' ? jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }) : null;
    const seller = await SellerModel.findByEmail(user.email);
    if (!seller) {
      return res.json({
        success: true,
        step: 'register_seller',
        message: 'Akun diaktifkan. Harap daftar sebagai seller.',
        token,
        id: user.id,
      });
    }

    setSellerCookie(req, res, seller);
    return res.json({
      success: true,
      step: mode === 'google' ? 'redirect_dashboard' : 'login_manual',
      message:
        mode === 'google'
          ? 'Akun diaktifkan & login otomatis.'
          : 'OTP valid. Akun diaktifkan. Silakan login manual.',
      token,
      id: user.id,
      seller_id: seller.id,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  try {
    const user = await UserModel.findByEmail(email);
    if (!user || !user.verified) {
      return res.status(403).json({ error: 'Akun tidak ditemukan atau belum diverifikasi.' });
    }
    if (!user.password) return res.status(400).json({ error: 'Password user belum diatur.' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Password salah.' });

    const seller = await SellerModel.findByEmail(email);
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    if (!seller) {
      setUserCookie(req, res, user);
      return res.status(409).json({
        message: 'User ini belum terdaftar sebagai seller',
        token,
        user_info: { id: user.id, email: user.email, username: user.username, avatar: user.avatar || null },
      });
    }

    setSellerCookie(req, res, seller);
    return res.json({
      message: 'Login seller sukses.',
      token,
      seller_id: seller.id,
      store_name: seller.store_name,
      profile_seller: seller.store_image_url,
      email: seller.email,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function getProfile(req, res) {
  try {
    const sellerId = req.params.id || parseSellerCookie(req)?.id;
    if (!sellerId) return res.status(401).json({ error: 'Seller belum login.' });

    const [seller, balance, totalFollowers, followers] = await Promise.all([
      SellerModel.findById(sellerId),
      FinanceModel.getSellerBalance(sellerId),
      FollowModel.countBySeller(sellerId),
      FollowModel.findFollowersBySeller(sellerId),
    ]);

    if (!seller) return res.status(404).json({ error: 'Seller tidak ditemukan.' });

    const alamat_lengkap_combine = [
      seller.store_address || seller.alamat_lengkap || '',
      seller.kelurahan || '',
      seller.kecamatan || '',
      seller.kabupaten || seller.kota_kabupaten || '',
    ]
      .filter(Boolean)
      .join(', ');

    return res.json({
      seller: {
        ...seller,
        alamat_lengkap_combine,
        total_followers: totalFollowers || 0,
        followers: followers || [],
        bank_info: balance.exists
          ? {
              bank_code: balance.bank_code,
              account_number: balance.account_number,
              account_holder_name: balance.account_holder_name,
            }
          : null,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

async function requestPin(req, res) {
  try {
    const authentication = await authenticateSellerFromToken(req);
    if (authentication.error) return res.status(authentication.status).json({ error: authentication.error });
    if (req.params.id !== authentication.seller.id) return res.status(403).json({ error: 'Not allowed' });

    const balance = await FinanceModel.getSellerBalance(authentication.seller.id);
    if (!balance?.seller_pin_plain) return res.status(404).json({ error: 'PIN tidak ditemukan.' });

    if (process.env.SEND_SERVICE_URL) {
      await axios.post(
        `${process.env.SEND_SERVICE_URL}/send-email-seller-pin`,
        { email: authentication.user.email, pin: balance.seller_pin_plain },
        { timeout: 10000, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return res.json({ message: 'PIN telah dikirim ke email akun Anda.' });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal mengirim email PIN.' });
  }
}

async function changePin(req, res) {
  try {
    const authentication = await authenticateSellerFromToken(req);
    if (authentication.error) return res.status(authentication.status).json({ error: authentication.error });
    const sellerId = req.params.id;
    if (sellerId !== authentication.seller.id) return res.status(403).json({ error: 'Not allowed' });

    const { old_pin, new_pin } = req.body;
    if (!old_pin || !new_pin) return res.status(400).json({ error: 'PIN lama dan PIN baru diperlukan.' });
    if (!/^\d{4,6}$/.test(String(new_pin))) return res.status(400).json({ error: '⚠️ PIN baru harus 4-6 digit.' });

    const balance = await FinanceModel.getSellerBalance(sellerId);
    if (!balance.exists) return res.status(404).json({ error: 'Data seller tidak ditemukan.' });

    const isMatch = balance.seller_pin_hash ? await bcrypt.compare(String(old_pin), balance.seller_pin_hash) : false;
    if (!isMatch) return res.status(400).json({ error: '❌ PIN lama salah.' });

    const newPinHash = await bcrypt.hash(new_pin.toString(), 12);
    await FinanceModel.updateSellerBalance(sellerId, {
      seller_pin_hash: newPinHash,
      seller_pin_plain: new_pin.toString(),
    });

    if (process.env.SEND_SERVICE_URL) {
      axios
        .post(`${process.env.SEND_SERVICE_URL}/send-email-seller-pin-change`, { email: authentication.user.email })
        .catch(() => {});
    }
    return res.json({ message: '✅ PIN berhasil diubah.' });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

async function forgotPassword(req, res) {
  const { email, resetLink } = req.body;
  try {
    const user = await UserModel.findByEmail(email);
    if (!user) return res.status(404).json({ error: 'Email tidak ditemukan.' });
    const link = resetLink || `https://sellercihuy.sytes.net/forgot-password?email=${encodeURIComponent(email)}`;
    if (process.env.SEND_SERVICE_URL) {
      await axios.post(`${process.env.SEND_SERVICE_URL}/send-email`, { type: 'reset', email, resetLink: link });
    }
    return res.json({ message: 'Link reset password dikirim ke email.' });
  } catch {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function resetPassword(req, res) {
  const { email, newPassword } = req.body;
  try {
    const user = await UserModel.findByEmail(email);
    if (!user) return res.status(404).json({ error: 'Email tidak ditemukan.' });
    const hashed = await bcrypt.hash(newPassword, 10);
    await UserModel.updateByEmail(email, { password: hashed });
    return res.json({ message: 'Kata sandi berhasil direset.' });
  } catch {
    return res.status(500).json({ error: 'Gagal mereset kata sandi.' });
  }
}

async function updateSeller(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ error: '❌ Harus login sebagai seller' });

    const sellerId = req.params.id;
    if (sellerId !== sellerInfo.id) return res.status(403).json({ error: '❌ Tidak diizinkan' });

    const body = req.body || {};
    const {
      name, business_name, phone, store_name, store_address,
      provinsi_id, kabupaten_id, kecamatan_id, kelurahan_id,
      latitude, longitude, role, is_delivery_available, delivery_fee,
    } = body;

    if (String(is_delivery_available).toLowerCase() === 'true' && !delivery_fee) {
      return res.status(400).json({ error: '❌ Delivery fee wajib diisi jika delivery tersedia' });
    }

    const updateSellerPayload: Record<string, any> = {};
    const updateBalancePayload: Record<string, any> = {};
    const sensitiveFields: Record<string, any> = {};

    if (name) updateSellerPayload.name = name;
    if (business_name) updateSellerPayload.business_name = business_name;
    if (phone) updateSellerPayload.phone = phone;
    if (store_name) updateSellerPayload.store_name = store_name;
    if (store_address) updateSellerPayload.store_address = store_address;
    if (latitude) updateSellerPayload.latitude = parseFloat(latitude);
    if (longitude) updateSellerPayload.longitude = parseFloat(longitude);
    if (role) updateSellerPayload.role = role;

    if (typeof is_delivery_available !== 'undefined') {
      const isDeliveryAvailable = String(is_delivery_available).toLowerCase() === 'true';
      updateSellerPayload.is_delivery_available = isDeliveryAvailable;
      updateSellerPayload.delivery_fee = isDeliveryAvailable ? parseFloat(delivery_fee) : 0;
    } else if (delivery_fee) {
      updateSellerPayload.delivery_fee = parseFloat(delivery_fee);
    }

    if (req.file) {
      const filename = `store_${sellerId}_${Date.now()}.webp`;
      const buffer = await sharp(req.file.buffer).webp({ quality: 80 }).toBuffer();
      updateSellerPayload.store_image_url = await uploadFile({
        bucket: 'store-photos',
        filePath: filename,
        buffer,
        contentType: 'image/webp',
      });
    }

    if (provinsi_id) {
      updateSellerPayload.provinsi = await getWilayahName('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json', provinsi_id);
    }
    if (kabupaten_id && provinsi_id) {
      updateSellerPayload.kabupaten = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provinsi_id}.json`, kabupaten_id);
    }
    if (kecamatan_id && kabupaten_id) {
      updateSellerPayload.kecamatan = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${kabupaten_id}.json`, kecamatan_id);
    }
    if (kelurahan_id && kecamatan_id) {
      updateSellerPayload.kelurahan = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${kecamatan_id}.json`, kelurahan_id);
    }

    if (body.bank_code) {
      updateBalancePayload.bank_code = body.bank_code;
      sensitiveFields.bank_code = body.bank_code;
    }
    if (body.account_holder_name) {
      updateBalancePayload.account_holder_name = body.account_holder_name;
      sensitiveFields.account_holder_name = body.account_holder_name;
    }
    if (body.account_number) {
      updateBalancePayload.account_number = body.account_number;
      sensitiveFields.account_number = body.account_number;
    }

    if (Object.keys(updateSellerPayload).length > 0) {
      await SellerModel.updateById(sellerId, updateSellerPayload);
    }
    if (Object.keys(updateBalancePayload).length > 0) {
      await FinanceModel.updateSellerBalance(sellerId, updateBalancePayload);
    }
    if (name) {
      await ProductModel.updateSellerNameBySellerId(sellerId, name);
    }

    if (Object.keys(sensitiveFields).length > 0 && sellerInfo.email && process.env.SEND_SERVICE_URL) {
      axios
        .post(`${process.env.SEND_SERVICE_URL}/send-email-seller-sensitive`, {
          email: sellerInfo.email,
          fields: sensitiveFields,
        })
        .catch(() => {});
    }

    return res.json({
      message: '✅ Data seller berhasil diperbarui',
      seller: updateSellerPayload,
      balance: updateBalancePayload,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function loginGoogle(req, res) {
  const { id_token } = req.body;
  if (!id_token) return res.status(400).json({ error: 'ID token Google tidak ditemukan.' });

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const email = payload.email;
    const googleAvatar = payload.picture || null;

    const user = await UserModel.findByEmail(email);
    if (!user) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await UserModel.create({
        email,
        username: email.split('@')[0],
        password: null,
        otp_code: otp,
        otp_expires_at: expiresAt,
        verified: false,
        avatar: googleAvatar,
      });
      await sendOtp(email, otp);
      return res.status(201).json({
        success: true,
        step: 'verify_otp',
        message: 'User baru dibuat. OTP dikirim ke email.',
        email,
        avatar: googleAvatar,
      });
    }

    if (!user.verified) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await UserModel.updateByEmail(email, { otp_code: otp, otp_expires_at: expiresAt });
      await sendOtp(email, otp);
      return res.json({
        success: true,
        step: 'verify_otp',
        message: 'OTP dikirim ulang. Silakan verifikasi.',
        email,
        avatar: user.avatar || googleAvatar,
      });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const seller = await SellerModel.findByEmail(email);
    if (!seller) {
      setUserCookie(req, res, { ...user, avatar: user.avatar || googleAvatar });
      return res.status(409).json({
        message: 'User ini belum terdaftar sebagai seller',
        token,
        user_info: { id: user.id, email: user.email, username: user.username, avatar: user.avatar || googleAvatar },
      });
    }

    setSellerCookie(req, res, seller);
    return res.json({
      message: 'Login Google seller sukses.',
      token,
      seller_id: seller.id,
      store_name: seller.store_name,
      profile_seller: seller.store_image_url,
      email: seller.email,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Kesalahan server.' });
  }
}

async function deleteSeller(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo) return res.status(401).json({ error: '❌ Tidak ada sesi login seller.' });
  if (sellerInfo.id !== req.params.id) return res.status(403).json({ error: '❌ Tidak boleh menghapus seller lain.' });

  const sellerId = req.params.id;
  const mode = req.query.mode || 'account-only';

  try {
    const seller = await SellerModel.findById(sellerId);
    if (!seller) return res.status(404).json({ error: 'Seller tidak ditemukan.' });

    const balance = await FinanceModel.getSellerBalance(sellerId);
    if (balance.balance > 0) {
      await SellerModel.updateById(sellerId, {
        is_deleted: false,
        deletion_status: 'pending',
        deletion_request_date: new Date().toISOString(),
      });
      if (process.env.SEND_SERVICE_URL) {
        await axios.post(`${process.env.SEND_SERVICE_URL}/send-email-seller-deletion-request`, {
          data: {
            seller_id: sellerId,
            seller_name: seller.store_name || seller.name,
            seller_email: seller.email,
            balance_amount: balance.balance,
            bank_info: {
              bank_code: balance.bank_code,
              account_number: balance.account_number,
              account_holder_name: balance.account_holder_name,
            },
          },
        });
      }
      return res.json({
        message: `✅ Pengajuan penghapusan akun seller berhasil diajukan. Menunggu persetujuan admin karena ada saldo Rp ${balance.balance.toLocaleString()}. Mode: ${mode}`,
      });
    }

    await SellerModel.deleteWithMode(sellerId, mode);
    clearSellerCookie(req, res);
    return res.json({ message: `✅ Seller berhasil dihapus dengan mode: ${mode}` });
  } catch (err) {
    return res.status(500).json({ error: '❌ Terjadi kesalahan saat menghapus seller.' });
  }
}

async function getSession(req, res) {
  try {
    const userId = getBearerUserId(req) || parseUserCookie(req)?.id;
    const cookieSeller = parseSellerCookie(req);

    if (userId) {
      const user = await UserModel.findById(userId, ['id', 'email', 'verified', 'username', 'avatar']);
      if (user?.verified && user.email) {
        const seller = await SellerModel.findByEmail(user.email, ['id', 'email', 'store_name', 'store_image_url']);
        if (seller) {
          setSellerCookie(req, res, seller);
          return res.json({
            is_seller: true,
            user_id: user.id,
            seller_id: seller.id,
            email: seller.email,
            store_name: seller.store_name,
            profile_seller: seller.store_image_url,
          });
        }
        return res.status(403).json({
          is_seller: false,
          user_id: user.id,
          email: user.email,
          error: 'User ini belum terdaftar sebagai seller',
        });
      }
    }

    if (cookieSeller?.id) {
      const seller = await SellerModel.findById(cookieSeller.id, ['id', 'email', 'store_name', 'store_image_url']);
      if (seller) {
        setSellerCookie(req, res, seller);
        return res.json({
          is_seller: true,
          seller_id: seller.id,
          email: seller.email,
          store_name: seller.store_name,
          profile_seller: seller.store_image_url,
        });
      }
    }

    return res.status(401).json({ error: 'Sesi seller tidak ditemukan.' });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal memverifikasi sesi seller.' });
  }
}

async function logout(req, res) {
  clearSellerCookie(req, res);
  return res.json({ success: true, message: 'Logout seller berhasil.' });
}

module.exports = {
  authenticateSellerFromToken,
  changePin,
  deleteSeller,
  forgotPassword,
  getProfile,
  getSession,
  login,
  loginGoogle,
  logout,
  register,
  requestPin,
  resetPassword,
  updateSeller,
  verifyOtp,
};
