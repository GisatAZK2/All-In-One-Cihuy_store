const express = require('express');
const financeController = require('../controllers/financeController');
const { validateRequest } = require('../middleware/validate');
const { financeSchemas } = require('../validators/schemas');

const router = express.Router();

router.post('/withdraw/batch', validateRequest({ body: financeSchemas.userWithdrawBody }), financeController.withdrawBatch);
router.get('/withdrawals', financeController.listWithdrawals);
router.get('/transactions', financeController.listTransactions);
router.get('/balance', financeController.getBalance);

module.exports = router;
