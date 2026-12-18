const express = require('express');
const multer = require('multer');
const forumController = require('../../controllers/seller/forumController');
const detectSpam = require('../../middleware/detectSpam');
const verifyCaptcha = require('../../middleware/verifyCaptcha');

const router = express.Router();
const uploadStoreImage = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') cb(null, true);
    else cb(new Error('Gambar toko harus JPEG atau PNG'));
  },
});

router.post('/seller', uploadStoreImage.single('storeImage'), detectSpam, verifyCaptcha, forumController.registerSellerForum);
router.post('/resend-otp', detectSpam, verifyCaptcha, forumController.resendSellerOtp);

module.exports = router;
