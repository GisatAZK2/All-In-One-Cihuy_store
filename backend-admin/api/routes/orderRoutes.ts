const express = require('express');
const orderController = require('../controllers/orderController');

const router = express.Router();

router.get('/canceled', orderController.listCanceledOrders);
router.get('/received', orderController.listReceivedOrders);
router.post('/cart/checkout', orderController.checkout);
router.post('/cart/delivery-fee', orderController.calculateDeliveryFee);
router.post('/orders/:id/confirm-receive', orderController.confirmReceive);
router.delete('/orders/:id', orderController.deleteOrder);
router.get('/allpendingpayments', orderController.listPendingPayments);
router.get('/all', orderController.listAllOrders);
router.get('/:orderId', orderController.getOrderById);

module.exports = router;
