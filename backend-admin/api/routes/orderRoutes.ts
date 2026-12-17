const express = require('express');
const orderController = require('../controllers/orderController');
const { validateRequest } = require('../middleware/validate');
const { orderSchemas } = require('../validators/schemas');

const router = express.Router();

router.get('/canceled', orderController.listCanceledOrders);
router.get('/received', orderController.listReceivedOrders);
router.post('/cart/checkout', validateRequest({ body: orderSchemas.checkoutBody }), orderController.checkout);
router.post('/cart/delivery-fee', validateRequest({ body: orderSchemas.deliveryFeeBody }), orderController.calculateDeliveryFee);
router.get('/orders/:id/pickup-qr', orderController.getPickupQr);
router.post('/orders/:id/payment-status', orderController.refreshPaymentStatus);
router.post('/orders/:id/confirm-receive', orderController.confirmReceive);
router.delete('/orders/:id', orderController.deleteOrder);
router.get('/allpendingpayments', orderController.listPendingPayments);
router.get('/all', orderController.listAllOrders);
router.get('/:orderId', orderController.getOrderById);

module.exports = router;
