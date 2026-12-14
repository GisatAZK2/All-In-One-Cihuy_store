const express = require('express');
const multer = require('multer');
const forumController = require('../../controllers/seller/forumController');

const router = express.Router();
const uploadStoreImage = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') cb(null, true);
    else cb(new Error('Gambar toko harus JPEG atau PNG'));
  },
});

router.post('/seller', uploadStoreImage.single('storeImage'), forumController.registerSellerForum);

module.exports = router;
