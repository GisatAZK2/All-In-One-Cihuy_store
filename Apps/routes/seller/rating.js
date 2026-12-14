const express = require('express');
const sellerRatingController = require('../../controllers/seller/ratingController');

const router = express.Router();

router.post('/ratings/:id/reply', sellerRatingController.replyToRating);
router.get('/ratings', sellerRatingController.listSellerRatings);
router.get('/ratings/:id', sellerRatingController.getSellerRatingById);

module.exports = router;
