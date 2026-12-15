const express = require('express');
const multer = require('multer');
const sellerOrderController = require('../../controllers/seller/orderController');
const { validateRequest } = require('../../middleware/validate');
const { orderSchemas } = require('../../validators/schemas');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const router = express.Router();

router.get('/seller/all', sellerOrderController.getAllSellerOrders);
router.get('/seller/cancelled', sellerOrderController.getCancelledSellerOrders);
router.get('/seller/completed', sellerOrderController.getCompletedSellerOrders);
router.get('/seller/:orderId', sellerOrderController.getSellerOrderById);
router.put('/orders/:id/status', validateRequest({ body: orderSchemas.sellerStatusBody }), sellerOrderController.updateOrderStatus);
router.post('/orders/:id/verify-pod', upload.single('proof'), validateRequest({ body: orderSchemas.verifyPodBody }), sellerOrderController.verifyPod);

module.exports = router;
