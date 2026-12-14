const express = require('express');
const statsController = require('../../controllers/seller/statsController');

const router = express.Router();

router.get('/history-order-by-day', statsController.getHistoryOrderByDay);
router.get('/order/daily', statsController.getDailyOrders);

module.exports = router;
