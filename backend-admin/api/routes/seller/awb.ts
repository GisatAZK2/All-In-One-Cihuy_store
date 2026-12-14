const express = require('express');
const awbController = require('../../controllers/seller/awbController');

const router = express.Router();
router.post('/seller/generate-awb', awbController.generateAwb);

module.exports = router;
