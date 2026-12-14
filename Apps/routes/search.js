const express = require('express');
const searchController = require('../controllers/searchController');

const router = express.Router();

router.get('/', searchController.searchProducts);
router.get('/seller', searchController.searchSellers);
router.get('/meta', searchController.searchMeta);
router.get('/suggest', searchController.suggest);
router.get('/allproduct', searchController.getAllProductsPaginated);

module.exports = router;
