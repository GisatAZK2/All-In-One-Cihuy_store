const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

router.get('/nearby-by-location', productController.getNearbyByLocation);
router.get('/terlaris', productController.getTerlaris);
router.get('/allproduct', productController.getAllProducts);
router.get('/sorted', productController.getSortedByDiscount);
router.get('/trending', productController.getTrending);
router.get('/by-category/:category_id', productController.getByCategory);
router.get('/:id', productController.getProductById);
router.get('/:productId/ratings', productController.getProductRatings);
router.get('/:id/suggestions', productController.getProductSuggestions);

module.exports = router;
