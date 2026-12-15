const express = require('express');
const sellerFinanceController = require('../../controllers/seller/financeController');
const { validateRequest } = require('../../middleware/validate');
const { financeSchemas } = require('../../validators/schemas');

const router = express.Router();

router.post('/withdraw/signature', validateRequest({ body: financeSchemas.sellerSignWithdrawBody }), sellerFinanceController.signWithdraw);
router.post('/withdraw/batch', validateRequest({ body: financeSchemas.sellerWithdrawBody }), sellerFinanceController.withdrawBatch);
router.get('/withdrawals', sellerFinanceController.listWithdrawals);
router.get('/transactions', sellerFinanceController.listTransactions);
router.get('/escrow-ledger', sellerFinanceController.getEscrowLedger);
router.get('/bookkeeping/export', sellerFinanceController.exportBookkeeping);
router.get('/balance', sellerFinanceController.getBalance);
router.get('/listbank', sellerFinanceController.listBanks);

module.exports = router;
