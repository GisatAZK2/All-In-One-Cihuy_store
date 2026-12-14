const express = require('express');
const multer = require('multer');
const sellerAuthController = require('../../controllers/seller/authController');
const detectSpam = require('../../middleware/detectSpam');
const verifyCaptcha = require('../../middleware/verifyCaptcha');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const uploadStoreImage = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') cb(null, true);
    else cb(new Error('Gambar toko harus JPEG atau PNG'));
  },
});

router.post('/register', detectSpam, upload.single('avatar'), verifyCaptcha, sellerAuthController.register);
router.post('/verify-otp', sellerAuthController.verifyOtp);
router.post('/login', detectSpam, verifyCaptcha, sellerAuthController.login);
router.get('/profile/:id', sellerAuthController.getProfile);
router.post('/seller/request-pin/:id', sellerAuthController.requestPin);
router.post('/seller/change-pin/:id', sellerAuthController.changePin);
router.post('/forgot-password', detectSpam, verifyCaptcha, sellerAuthController.forgotPassword);
router.post('/reset-password', detectSpam, verifyCaptcha, sellerAuthController.resetPassword);
router.put('/seller/update/:id', uploadStoreImage.single('store_image_url'), sellerAuthController.updateSeller);
router.get('/session', sellerAuthController.getSession);
router.post('/logout', sellerAuthController.logout);
router.post('/login/google', sellerAuthController.loginGoogle);
router.delete('/seller/:id', sellerAuthController.deleteSeller);

module.exports = router;
