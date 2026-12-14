const express = require('express');
const multer = require('multer');
const discountController = require('../controllers/discountController');

const router = express.Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/event', upload.single('banner'), discountController.createEvent);
router.get('/event/list', discountController.listEvents);
router.get('/event/:eventId', discountController.getEventById);
router.get('/flash-sale-customer/list', discountController.listCustomerFlashSales);
router.get('/flash-sale-customer/:id', discountController.getCustomerFlashSaleById);
router.get('/flash-sale/:id', discountController.getLegacyFlashSaleById);

module.exports = router;
