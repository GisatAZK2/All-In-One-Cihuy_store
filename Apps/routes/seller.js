const express = require('express');
const sellerPublicController = require('../controllers/sellerPublicController');

const router = express.Router();

router.get('/allseller', sellerPublicController.getAllSellers);
router.get('/:id', sellerPublicController.getSellerById);
router.get('/:sellerId/ratings', sellerPublicController.getSellerRatings);
router.post('/sellers/:id/follow', sellerPublicController.followSeller);
router.delete('/sellers/:id/unfollow', sellerPublicController.unfollowSeller);

module.exports = router;
