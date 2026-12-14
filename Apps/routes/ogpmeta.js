const express = require('express');
const ogpController = require('../controllers/ogpController');

const router = express.Router();
router.get('/:id', ogpController.getProductShareMeta);

module.exports = router;
