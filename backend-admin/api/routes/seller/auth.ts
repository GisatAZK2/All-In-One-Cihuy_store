const express = require('express');
const multer = require('multer');
const sellerAuthController = require('../../controllers/seller/authController');
const detectSpam = require('../../middleware/detectSpam');
const { validateRequest } = require('../../middleware/validate');
const verifyCaptcha = require('../../middleware/verifyCaptcha');
const { authSchemas } = require('../../validators/schemas');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const uploadStoreImage = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') cb(null, true);
    else cb(new Error('Gambar toko harus JPEG atau PNG'));
  },
});

router.post('/register', detectSpam, upload.single('avatar'), verifyCaptcha, validateRequest({ body: authSchemas.registerBody }), sellerAuthController.register);
router.post('/verify-otp', validateRequest({ body: authSchemas.verifyOtpBody }), sellerAuthController.verifyOtp);
router.post('/login', detectSpam, verifyCaptcha, validateRequest({ body: authSchemas.loginBody }), sellerAuthController.login);
router.get('/profile/:id', sellerAuthController.getProfile);
router.post('/seller/request-pin/:id', sellerAuthController.requestPin);
router.post('/seller/change-pin/:id', validateRequest({ body: authSchemas.changePinBody }), sellerAuthController.changePin);
router.post('/forgot-password', detectSpam, verifyCaptcha, sellerAuthController.forgotPassword);
router.post('/reset-password', detectSpam, verifyCaptcha, validateRequest({ body: authSchemas.resetPasswordBody }), sellerAuthController.resetPassword);
router.put('/seller/update/:id', uploadStoreImage.single('store_image_url'), sellerAuthController.updateSeller);
router.get('/session', sellerAuthController.getSession);
router.post('/logout', sellerAuthController.logout);
router.post('/login/google', sellerAuthController.loginGoogle);
router.delete('/seller/:id', sellerAuthController.deleteSeller);

module.exports = router;
