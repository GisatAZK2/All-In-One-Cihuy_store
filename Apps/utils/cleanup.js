const express = require('express');
const UserModel = require('../models/UserModel');

const router = express.Router();
const CRON_SECRET = process.env.CRON_SECRET || 'defaultsecret';

router.get('/cron/cleanup-users', async (req, res) => {
  if (req.query.secret !== CRON_SECRET) {
    return res.status(403).json({ error: 'Akses ditolak 🛑' });
  }
  try {
    const count = await UserModel.deleteExpiredUnverified(new Date().toISOString());
    return res.json({ message: `✅ ${count || 0} akun tidak diverifikasi dihapus.` });
  } catch (err) {
    console.error('🔥 Cron cleanup error:', err.message);
    return res.status(500).json({ error: 'Gagal saat proses cleanup.' });
  }
});

module.exports = router;
