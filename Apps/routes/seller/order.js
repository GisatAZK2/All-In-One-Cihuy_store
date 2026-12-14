const express = require('express');
const sellerOrderController = require('../../controllers/seller/orderController');

const router = express.Router();

router.get('/seller/all', sellerOrderController.getAllSellerOrders);
router.get('/seller/cancelled', sellerOrderController.getCancelledSellerOrders);
router.get('/seller/completed', sellerOrderController.getCompletedSellerOrders);
router.get('/seller/:orderId', sellerOrderController.getSellerOrderById);
router.put('/orders/:id/status', sellerOrderController.updateOrderStatus);

module.exports = router;
