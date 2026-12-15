const express = require('express');
const multer = require('multer');
const sellerProductController = require('../../controllers/seller/productController');

const router = express.Router();

const uploadMulter = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('❌ Hanya file gambar yang diizinkan'));
  },
});

const uploadFields = uploadMulter.fields([
  { name: 'productImages', maxCount: 10 },
  { name: 'variantImages', maxCount: 10 },
]);

const { validateRequest } = require('../../middleware/validate');
const { productSchemas } = require('../../validators/schemas');

router.post('/upload', uploadFields, validateRequest({ body: productSchemas.sellerUploadBody }), sellerProductController.uploadProduct);
router.get('/allproduct', sellerProductController.getAllProducts);
router.get('/by-category/:category_id', sellerProductController.getProductsByCategory);
router.get('/:id', sellerProductController.getProductById);
router.put('/:id', uploadFields, sellerProductController.updateProduct);
router.delete('/delete/:id', sellerProductController.deleteProduct);

module.exports = router;
