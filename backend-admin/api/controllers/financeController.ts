const FinanceModel = require('../models/FinanceModel');
const { parseUserCookie } = require('../utils/sessionHelper');


async function withdrawBatch(req, res) {
  const userInfo = parseUserCookie(req);
  if (!userInfo?.id || userInfo.id !== req.body?.user_id) {
    return res.status(401).json({ message: 'Unauthorized user.' });
  }
  return res.status(501).json({ message: 'Pencairan saldo ke rekening belum tersedia pada integrasi Midtrans.' });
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
      provider_reference: withdrawal.provider_disbursement_id,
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
