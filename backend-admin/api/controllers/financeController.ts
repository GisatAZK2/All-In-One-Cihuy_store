const axios = require('axios');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const FinanceModel = require('../models/FinanceModel');
const UserModel = require('../models/UserModel');
const { generateSignature, mapXenditToDBStatus } = require('../services/paymentService');
const { parseUserCookie } = require('../utils/sessionHelper');

const WITHDRAW_SECRET = process.env.WITHDRAW_SECRET || 'please_set_a_real_withdraw_secret_in_env';

async function withdrawBatch(req, res) {
  try {
    const { user_id, amount, bank_code, account_number, pin, channel_properties, timestamp, signature } = req.body;
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id || userInfo.id !== user_id) {
      return res.status(401).json({ message: '❌ Unauthorized user.' });
    }
    if (!user_id || !amount || !bank_code || !account_number || !pin || !signature) {
      return res.status(400).json({ error: 'Missing required fields for disbursement withdraw' });
    }

    const balanceData = await FinanceModel.getUserBalance(user_id);
    if (!balanceData.user_pin_hash) return res.status(400).json({ message: '❌ PIN belum diset.' });

    const isPinValid = await bcrypt.compare(pin.toString(), balanceData.user_pin_hash);
    if (!isPinValid) return res.status(403).json({ message: '❌ PIN salah.' });
    if (amount > balanceData.balance) {
      return res.status(400).json({ error: 'Saldo tidak mencukupi', balance: balanceData.balance });
    }

    const userData = await UserModel.findById(user_id, ['id', 'username']);
    if (!userData) return res.status(404).json({ error: 'User not found' });

    const accountHolderName =
      channel_properties?.account_holder_name || balanceData.account_holder_name || userData.username;
    const ts = timestamp || Date.now();
    const expectedSignature = generateSignature(
      { userId: userData.id, amount, bankCode: bank_code, accountNumber: account_number, accountHolderName, timestamp: ts },
      WITHDRAW_SECRET
    );
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    const receivedBuffer = typeof signature === 'string' ? Buffer.from(signature, 'hex') : Buffer.alloc(0);
    if (receivedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const disbursePayload = {
      external_id: `disb-user-${userData.id}-${ts}`,
      amount: Math.round(amount),
      bank_code,
      account_holder_name: accountHolderName,
      account_number,
      description: `Withdraw saldo user ${userData.username}`,
    };

    const response = await axios.post('https://api.xendit.co/disbursements', disbursePayload, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${process.env.XENDIT_SECRET_KEY}:`).toString('base64'),
      },
    });
    const disburseResp = response.data;
    const dbStatus = mapXenditToDBStatus(disburseResp?.status || 'pending');
    const shouldDeduct = ['pending', 'processing', 'success'].includes(dbStatus);

    if (disburseResp && (disburseResp.id || disburseResp.external_id)) {
      if (shouldDeduct) {
        await FinanceModel.updateUserBalance(user_id, { balance: balanceData.balance - amount });
        await FinanceModel.recordUserTransaction({
          userId: user_id,
          amount: -amount,
          type: 'withdrawal',
          metadata: disburseResp ?? {},
          signature,
        });
      }

      await FinanceModel.createUserWithdrawal({
        user_id,
        amount,
        status: dbStatus,
        external_id: disbursePayload.external_id,
        xendit_disbursement_id: disburseResp.id || disbursePayload.external_id,
        bank_code,
        account_holder_name: accountHolderName,
        account_number,
        created_at: new Date().toISOString(),
        metadata: disburseResp ?? {},
        idempotency_key: crypto.randomUUID(),
      });
    }

    return res.json({
      message: 'Withdraw disbursement dikirim ke Xendit (status sudah dimap ke DB).',
      db_status: dbStatus,
      disbursementPayload: disbursePayload,
      xenditResponse: disburseResp,
    });
  } catch (err) {
    console.error('❌ Error di withdraw disbursement:', err);
    return res.status(500).json({ message: 'Gagal memproses withdraw disbursement', error: err.message });
  }
}

async function listWithdrawals(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai user.' });

    const { limit = 20, offset = 0, status } = req.query;
    const [withdrawals, transactions] = await Promise.all([
      FinanceModel.listUserWithdrawals(userInfo.id, { limit: Number(limit), offset: Number(offset), status }),
      FinanceModel.listUserTransactions(userInfo.id),
    ]);

    const formattedWithdrawals = withdrawals.map((withdrawal) => ({
      id: withdrawal.id,
      amount: withdrawal.amount,
      status: withdrawal.status,
      created_at: withdrawal.created_at,
      bank_info: {
        code: withdrawal.bank_code,
        holder_name: withdrawal.account_holder_name,
        ...(withdrawal.account_number && { number: `****${withdrawal.account_number.slice(-4)}` }),
      },
      xendit_id: withdrawal.xendit_disbursement_id,
      transaction: transactions.find((t) => t.order_id === withdrawal.id && t.type === 'withdrawal') || null,
    }));

    return res.status(200).json({
      withdrawals: formattedWithdrawals,
      pagination: {
        limit: Number(limit),
        offset: Number(offset),
        has_more: formattedWithdrawals.length === Number(limit),
        total: withdrawals.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal mengambil riwayat withdraw.' });
  }
}

async function listTransactions(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai user.' });

    const { limit = 20, offset = 0, type } = req.query;
    const data = await FinanceModel.listUserTransactions(userInfo.id, {
      limit: Number(limit),
      offset: Number(offset),
      type,
    });

    const formattedTransactions = data.map((t) => ({
      id: t.id,
      amount: t.amount,
      type: t.type,
      timestamp: t.timestamp,
      metadata: t.metadata,
      signature: t.signature,
    }));

    return res.status(200).json({
      transactions: formattedTransactions,
      pagination: {
        limit: Number(limit),
        offset: Number(offset),
        has_more: formattedTransactions.length === Number(limit),
        total: data.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal mengambil riwayat transaksi.' });
  }
}

async function getBalance(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai user.' });

    const balance = await FinanceModel.getUserBalance(userInfo.id);
    return res.status(200).json({
      balance: {
        total: balance.balance,
        withdrawable: balance.balance,
        bank_code: balance.bank_code,
        account_holder_name: balance.account_holder_name,
        account_number: balance.account_number,
        pending: 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal mengambil data balance.' });
  }
}

module.exports = { getBalance, listTransactions, listWithdrawals, withdrawBatch };
