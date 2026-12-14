const express = require('express');
const webhookController = require('../controllers/webhookController');

const router = express.Router();

router.post('/payment/webhook', webhookController.handlePaymentWebhook);
router.post('/withdraw/webhook', webhookController.handleWithdrawWebhook);

module.exports = router;
