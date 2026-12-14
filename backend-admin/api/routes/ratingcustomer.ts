const express = require('express');
const multer = require('multer');
const ratingController = require('../controllers/ratingController');

const router = express.Router();
const upload = multer();

router.post('/:id/rating', upload.array('images'), ratingController.createRating);
router.get('/all', ratingController.requireUser, ratingController.getAllUserRatings);
router.get('/order/:orderId', ratingController.requireUser, ratingController.getRatingsByOrder);

module.exports = router;
