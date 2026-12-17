const path = require('path');
const axios = require('axios');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const sharp = require('sharp');
const FinanceModel = require('../models/FinanceModel');
const FollowModel = require('../models/FollowModel');
const SellerModel = require('../models/SellerModel');
const UserModel = require('../models/UserModel');
const { removeFiles, uploadFile } = require('../services/storageService');
const { getWilayahName } = require('../services/wilayahService');
const {
  clearUserCookie,
  parseUserCookie,
  setSellerCookie,
  setUserCookie,
} = require('../utils/sessionHelper');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function sendOtpEmail(email, code) {
  const sendUrl = process.env.SEND_SERVICE_URL;
  if (!sendUrl) return;
  await axios.post(`${sendUrl}/send-email`, { type: 'otp', email, code }).catch((err) => {
    console.error('❌ Gagal kirim OTP:', err.message);
  });
}

async function register(req, res) {
  const { email, password, username } = req.body;
  try {
    if (!email || !password) return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    const existingUser = await UserModel.findByEmail(email, ['id', 'verified', 'avatar']);
    if (existingUser?.verified) return res.status(400).json({ error: 'Email sudah digunakan.' });

    const finalUsername = username && username.trim() !== '' ? username.trim() : email.split('@')[0];
    const hashed = await bcrypt.hash(password, 10);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    let avatarPath = process.env.DEFAULT_AVATAR_URL || '/uploads/avatars/default.png';
    if (req.file && !existingUser?.avatar) {
      const filename = `avatar_${Date.now()}.webp`;
      const buffer = await sharp(req.file.buffer).webp({ quality: 80 }).toBuffer();
      avatarPath = await uploadFile({
        bucket: 'avatars',
        filePath: filename,
        buffer,
        contentType: 'image/webp',
        upsert: true,
      });
    }

    const userValues = {
      email,
      username: finalUsername,
      password: hashed,
      otp_code: otp,
      otp_expires_at: expiresAt,
      verified: false,
      avatar: existingUser?.avatar || avatarPath,
    };
    const newUser = existingUser
      ? await UserModel.updateByEmail(email, userValues)
      : await UserModel.create(userValues);

    await FinanceModel.upsertUserBalance(newUser.id, {});
    sendOtpEmail(email, otp);
    return res.status(existingUser ? 200 : 201).json({
      message: existingUser ? 'Pendaftaran dilanjutkan. OTP baru dikirim ke email.' : 'User dibuat. OTP dikirim ke email.',
    });
  } catch (err) {
    console.error('Error saat register:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function verifyOtp(req, res) {
  const { email, otp, mode = 'email' } = req.body;
  try {
    const user = await UserModel.findByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    const expiresMs = user.otp_expires_at ? new Date(user.otp_expires_at).getTime() : 0;
    if (user.otp_code !== otp || expiresMs <= Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP salah atau kadaluarsa.' });
    }

    await UserModel.updateByEmail(email, { verified: true, otp_code: null, otp_expires_at: null });

    if (mode === 'google') {
      const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
      const seller = await SellerModel.findByEmail(email, ['id', 'email', 'store_name']);
      setUserCookie(req, res, { id: user.id, email: user.email, username: user.username, seller_id: seller?.id || null });
      if (seller) setSellerCookie(req, res, seller);
      return res.json({
        success: true,
        step: 'redirect_dashboard',
        message: 'OTP valid. Akun diaktifkan & login otomatis.',
        token,
        id: user.id,
        seller_id: seller?.id || null,
        store_name: seller?.store_name || null,
      });
    }

    return res.json({
      success: true,
      step: 'login_manual',
      message: 'OTP valid. Akun diaktifkan. Silakan login manual.',
    });
  } catch (err) {
    console.error('OTP Error:', err);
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

    const match = await bcrypt.compare(password, user.password || '');
    if (!match) return res.status(401).json({ error: 'Password salah.' });

    const seller = await SellerModel.findByEmail(email, ['id', 'email', 'store_name']);
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    const cookiePayload = {
      id: user.id,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      seller_id: seller ? seller.id : null,
      ...(seller?.store_name ? { store_name: seller.store_name } : {}),
    };
    setUserCookie(req, res, cookiePayload);
    if (seller) setSellerCookie(req, res, seller);

    return res.json({
      message: 'Login sukses.',
      token,
      ...cookiePayload,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function forgotPassword(req, res) {
  const { email, resetLink } = req.body;
  try {
    const user = await UserModel.findByEmail(email);
    if (!user) return res.status(404).json({ error: 'Email tidak ditemukan.' });

    const link = resetLink || `https://cihuy.sytes.net/reset-password?email=${encodeURIComponent(email)}`;
    if (process.env.SEND_SERVICE_URL) {
      await axios.post(`${process.env.SEND_SERVICE_URL}/send-email`, { type: 'reset', email, resetLink: link });
    }
    return res.json({ message: 'Link reset password dikirim ke email.' });
  } catch (err) {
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
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

async function checkPin(req, res) {
  try {
    const balance = await FinanceModel.getUserBalance(req.params.id);
    return res.json({ hasPin: Boolean(balance?.user_pin_hash) });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal cek PIN.' });
  }
}

async function changePin(req, res) {
  try {
    const userId = req.params.id;
    const { old_pin, new_pin } = req.body;
    if (!new_pin) return res.status(400).json({ error: 'PIN baru diperlukan.' });
    if (new_pin.toString().length < 4 || new_pin.toString().length > 6) {
      return res.status(400).json({ error: 'PIN harus 4-6 digit.' });
    }

    const balance = await FinanceModel.getUserBalance(userId);
    if (!balance.exists) return res.status(404).json({ error: 'User balance tidak ditemukan.' });

    if (balance.user_pin_hash) {
      if (!old_pin) return res.status(400).json({ error: 'PIN lama diperlukan.' });
      const isMatch = await bcrypt.compare(old_pin.toString(), balance.user_pin_hash);
      if (!isMatch) return res.status(400).json({ error: 'PIN lama salah.' });
    }

    const newPinHash = await bcrypt.hash(new_pin.toString(), 12);
    await FinanceModel.updateUserBalance(userId, {
      user_pin_hash: newPinHash,
    });
    return res.json({ message: '✅ PIN berhasil diubah.' });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

async function requestPin(req, res) {
  try {
    const userId = req.params.id;
    const [user, balance] = await Promise.all([
      UserModel.findById(userId, ['id', 'email']),
      FinanceModel.getUserBalance(userId),
    ]);
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });
    return res.status(400).json({
      error: 'Demi keamanan, PIN tidak lagi disimpan dalam plaintext dan tidak dapat dikirim ulang via email. Silakan gunakan fitur ganti/reset PIN.',
    });
    return res.json({ message: '✅ PIN telah dikirim ke email.' });
  } catch (err) {
    return res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
}

async function getUserProfile(req, res) {
  const userInfo = parseUserCookie(req);
  if (!userInfo) return res.status(401).json({ error: 'Tidak ada sesi login.' });
  if (userInfo.id !== req.params.id) return res.status(403).json({ error: 'Sesi login tidak valid.' });

  try {
    const [user, totalFollowing, followingSellers, balanceData] = await Promise.all([
      UserModel.findById(req.params.id, [
        'id', 'email', 'username', 'verified', 'avatar',
        'provinsi', 'kota_kabupaten', 'kecamatan', 'kelurahan', 'kode_pos',
        'nama_penerima', 'no_telepon', 'alamat_lengkap',
      ]),
      FollowModel.countByUser(req.params.id),
      FollowModel.findFollowingSellers(req.params.id),
      FinanceModel.getUserBalance(req.params.id),
    ]);

    if (!user) return res.status(404).json({ error: 'User tidak ditemukan.' });

    const alamat_lengkap_combine = [
      user.alamat_lengkap,
      user.kelurahan,
      user.kecamatan,
      user.kota_kabupaten,
      user.kode_pos,
    ]
      .filter(Boolean)
      .join(', ');

    return res.json({
      user: {
        ...user,
        alamat_lengkap_combine,
        total_following: totalFollowing || 0,
        following_sellers: followingSellers || [],
        balance: balanceData.exists
          ? {
              balance: balanceData.balance,
              updated_at: balanceData.updated_at,
              bank_code: balanceData.bank_code,
              account_holder_name: balanceData.account_holder_name,
              account_number: balanceData.account_number,
            }
          : null,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal mengambil data pengguna.', detail: err.message });
  }
}

async function updateUserProfile(req, res) {
  try {
    const userId = req.params.id;
    const {
      username, password, nama_penerima, no_telepon, alamat_lengkap, kode_pos,
      provinsi_id, provinsi, kota_id, kota, kecamatan_id, kecamatan, kelurahan_id, kelurahan,
      bank_code, account_holder_name, account_number,
    } = req.body;

    let avatarUrl = null;
    if (req.file) {
      const existingUser = await UserModel.findById(userId, ['avatar']);
      const fileExt = path.extname(req.file.originalname).toLowerCase();
      const fileName = `avatar_${userId}_${Date.now()}${fileExt}`;
      avatarUrl = await uploadFile({
        bucket: 'avatars',
        filePath: fileName,
        buffer: req.file.buffer,
        contentType: req.file.mimetype,
        upsert: true,
      });
      if (existingUser?.avatar) {
        await removeFiles({ bucket: 'avatars', paths: [existingUser.avatar] });
      }
    }

    const updateUsers: Record<string, any> = {};
    if (username?.trim()) updateUsers.username = username.trim();
    if (password?.trim()) updateUsers.password = await bcrypt.hash(password, 10);
    if (avatarUrl) updateUsers.avatar = avatarUrl;
    if (nama_penerima?.trim()) updateUsers.nama_penerima = nama_penerima.trim();
    if (no_telepon?.trim()) updateUsers.no_telepon = no_telepon.trim();
    if (alamat_lengkap?.trim()) updateUsers.alamat_lengkap = alamat_lengkap.trim();
    if (kode_pos?.trim()) updateUsers.kode_pos = kode_pos.trim();

    const provId = provinsi_id || provinsi;
    const kotaId = kota_id || kota;
    const kecId = kecamatan_id || kecamatan;
    const kelId = kelurahan_id || kelurahan;

    if (provId) {
      const provName = await getWilayahName('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json', provId);
      if (!provName) return res.status(400).json({ error: 'Provinsi tidak valid.' });
      updateUsers.provinsi = provName;
    }
    if (kotaId && provId) {
      const kotaName = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${provId}.json`, kotaId);
      if (!kotaName) return res.status(400).json({ error: 'Kabupaten/Kota tidak valid.' });
      updateUsers.kota_kabupaten = kotaName;
    }
    if (kecId && kotaId) {
      const kecName = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/districts/${kotaId}.json`, kecId);
      if (!kecName) return res.status(400).json({ error: 'Kecamatan tidak valid.' });
      updateUsers.kecamatan = kecName;
    }
    if (kelId && kecId) {
      const kelName = await getWilayahName(`https://www.emsifa.com/api-wilayah-indonesia/api/villages/${kecId}.json`, kelId);
      if (!kelName) return res.status(400).json({ error: 'Kelurahan tidak valid.' });
      updateUsers.kelurahan = kelName;
    }

    const updateBalances: Record<string, any> = {};
    if (bank_code?.trim()) updateBalances.bank_code = bank_code.trim();
    if (account_holder_name?.trim()) updateBalances.account_holder_name = account_holder_name.trim();
    if (account_number?.trim()) updateBalances.account_number = account_number.trim();

    const userData =
      Object.keys(updateUsers).length > 0
        ? await UserModel.updateById(userId, updateUsers)
        : await UserModel.findById(userId, [
            'id', 'email', 'username', 'avatar', 'provinsi', 'kota_kabupaten',
            'kecamatan', 'kelurahan', 'kode_pos', 'nama_penerima', 'no_telepon', 'alamat_lengkap',
          ]);

    if (Object.keys(updateBalances).length > 0) {
      await FinanceModel.upsertUserBalance(userId, updateBalances);
    }
    const balanceData = await FinanceModel.getUserBalance(userId);

    return res.json({
      message: '✅ User berhasil diupdate.',
      user: {
        ...userData,
        balance: balanceData.exists
          ? {
              bank_code: balanceData.bank_code,
              account_holder_name: balanceData.account_holder_name,
              account_number: balanceData.account_number,
            }
          : {},
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal update user.', detail: err.message });
  }
}

async function deleteUser(req, res) {
  const userInfo = parseUserCookie(req);
  if (!userInfo) return res.status(401).json({ error: 'Tidak ada sesi login.' });
  if (userInfo.id !== req.params.id) return res.status(403).json({ error: 'Tidak boleh hapus user lain.' });

  try {
    await UserModel.deleteCascade(req.params.id);
    clearUserCookie(req, res);
    return res.json({ message: 'User berhasil dihapus beserta semua data terkait.' });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ error: 'Gagal menghapus user.' });
  }
}

async function loginGoogle(req, res) {
  const { id_token } = req.body;
  if (typeof id_token !== 'string' || !id_token) {
    return res.status(400).json({ error: 'ID token Google tidak ditemukan.' });
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return res.status(503).json({ error: 'Google OAuth belum dikonfigurasi.' });
    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ error: 'Token Google tidak memiliki email terverifikasi.' });
    }

    const email = payload.email.toLowerCase();
    const googleAvatar = payload.picture || null;

    let user = await UserModel.findByGoogleId(payload.sub);
    if (user && String(user.email).toLowerCase() !== email) {
      return res.status(401).json({ error: 'Identitas Google tidak cocok dengan akun.' });
    }
    user ||= await UserModel.findByEmail(email);

    if (!user) {
      user = await UserModel.create({
        email,
        username: email.split('@')[0],
        password: null,
        google_id: payload.sub,
        otp_code: null,
        otp_expires_at: null,
        verified: true,
        avatar: googleAvatar,
      });
    } else {
      if (user.google_id && user.google_id !== payload.sub) {
        return res.status(409).json({ error: 'Email ini sudah terhubung ke akun Google lain.' });
      }
      user = await UserModel.updateByEmail(email, {
        google_id: payload.sub,
        verified: true,
        otp_code: null,
        otp_expires_at: null,
        avatar: user.avatar || googleAvatar,
      });
    }

    const seller = await SellerModel.findByEmail(email, ['id', 'email', 'store_name']);
    const sellerId = seller ? seller.id : null;
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    const cookiePayload = {
      id: user.id,
      email: user.email,
      username: user.username,
      avatar: user.avatar || googleAvatar,
      seller_id: sellerId,
      ...(seller?.store_name ? { store_name: seller.store_name } : {}),
    };
    setUserCookie(req, res, cookiePayload);
    if (seller) setSellerCookie(req, res, seller);

    return res.json({
      message: 'Login Google sukses.',
      token,
      ...cookiePayload,
    });
  } catch (err) {
    console.error('[Google Login] Kesalahan server:', err);
    return res.status(500).json({ error: 'Kesalahan server.' });
  }
}

async function logout(req, res) {
  clearUserCookie(req, res);
  return res.json({ success: true, message: 'Logout pembeli berhasil.' });
}

module.exports = {
  changePin,
  checkPin,
  deleteUser,
  forgotPassword,
  getUserProfile,
  login,
  loginGoogle,
  logout,
  register,
  requestPin,
  resetPassword,
  updateUserProfile,
  verifyOtp,
};
