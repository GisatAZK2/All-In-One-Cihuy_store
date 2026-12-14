const express = require('express');
const sellerFinanceController = require('../../controllers/seller/financeController');

const router = express.Router();

router.post('/withdraw/signature', sellerFinanceController.signWithdraw);
router.post('/withdraw/batch', sellerFinanceController.withdrawBatch);
router.get('/withdrawals', sellerFinanceController.listWithdrawals);
router.get('/transactions', sellerFinanceController.listTransactions);
router.get('/balance', sellerFinanceController.getBalance);
router.get('/listbank', sellerFinanceController.listBanks);

module.exports = router;
