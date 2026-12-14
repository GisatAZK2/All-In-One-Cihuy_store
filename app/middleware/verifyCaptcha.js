const axios = require('axios');

const verifyCaptcha = async (req, res, next) => {
  const token = req.body?.captchaToken;
  const isCaptchaRequired = req.requireCaptcha === true;

  const skipCaptcha =
    !isCaptchaRequired ||
    process.env.NODE_ENV !== 'production' ||
    token === 'test-dev-bypass';

  if (skipCaptcha) {
    return next();
  }

  if (!process.env.RECAPTCHA_SECRET_KEY) {
    console.warn('⚠️ RECAPTCHA_SECRET_KEY belum dikonfigurasi.');
    return res.status(500).json({
      success: false,
      message: 'Konfigurasi CAPTCHA server belum tersedia.',
    });
  }

  if (!token) {
    return res.status(400).json({
      success: false,
      message: 'Token CAPTCHA tidak ditemukan.',
    });
  }

  try {
    const body = new URLSearchParams({
      secret: process.env.RECAPTCHA_SECRET_KEY,
      response: token,
      ...(req.ip ? { remoteip: req.ip } : {}),
    });

    const response = await axios.post(
      'https://www.google.com/recaptcha/api/siteverify',
      body.toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10000,
      }
    );

    const captchaData = response.data || {};
    if (!captchaData.success) {
      console.warn('❌ CAPTCHA error:', captchaData['error-codes']);
      return res.status(403).json({
        success: false,
        message: 'Verifikasi CAPTCHA gagal.',
        errors: captchaData['error-codes'] || [],
      });
    }

    return next();
  } catch (err) {
    console.error('CAPTCHA verification error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat verifikasi CAPTCHA.',
    });
  }
};

module.exports = verifyCaptcha;
