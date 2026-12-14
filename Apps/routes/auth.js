const express = require('express');
const multer = require('multer');
const authController = require('../controllers/authController');
const detectSpam = require('../middleware/detectSpam');
const verifyCaptcha = require('../middleware/verifyCaptcha');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const validTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'image/bmp', 'image/tiff', 'image/svg+xml', 'image/heif', 'image/heic',
    ];
    if (validTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Hanya file gambar yang diizinkan.'));
  },
});

router.post('/register', upload.single('avatar'), authController.register);
router.post('/verify-otp', authController.verifyOtp);
router.post('/login', detectSpam, verifyCaptcha, authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', detectSpam, verifyCaptcha, authController.resetPassword);
router.get('/user/:id/check-pin', authController.checkPin);
router.post('/user/change-pin/:id', authController.changePin);
router.post('/user/request-pin/:id', authController.requestPin);
router.get('/user/:id', authController.getUserProfile);
router.put('/user/:id', upload.single('avatar'), authController.updateUserProfile);
router.delete('/user/:id', authController.deleteUser);
router.post('/login/google', authController.loginGoogle);
router.post('/logout', authController.logout);

module.exports = router;
