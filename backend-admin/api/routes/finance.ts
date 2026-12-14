const express = require('express');
const financeController = require('../controllers/financeController');

const router = express.Router();

router.post('/withdraw/batch', financeController.withdrawBatch);
router.get('/withdrawals', financeController.listWithdrawals);
router.get('/transactions', financeController.listTransactions);
router.get('/balance', financeController.getBalance);

module.exports = router;
