const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const fetch = require('node-fetch');
const PDFDocument = require('pdfkit');
const EscrowLedgerModel = require('../../models/EscrowLedgerModel');
const FinanceModel = require('../../models/FinanceModel');
const SellerModel = require('../../models/SellerModel');
const UserModel = require('../../models/UserModel');
const {
  generateSignature,
  getPaymentChannelMetadata,
  mapXenditToDBStatus,
} = require('../../services/paymentService');

async function authenticateSeller(req) {
  const authorization = req.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) return { error: 'Authentication required', status: 401 };
  let decoded;
  try {
    decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return { error: 'Invalid or expired session', status: 401 };
  }
  const user = await UserModel.findById(decoded.id, ['id', 'email', 'verified']);
  if (!user || !user.verified) return { error: 'User is not allowed to withdraw', status: 403 };
  return { user };
}

async function getAuthenticatedSeller(req) {
  const authentication = await authenticateSeller(req);
  if (authentication.error) return authentication;
  const seller = await SellerModel.findByEmail(authentication.user.email || '', ['id', 'email', 'store_name']);
  if (!seller) return { error: 'Seller account not found', status: 403 };
  return { ...authentication, seller };
}

async function signWithdraw(req, res) {
  try {
    const authentication = await authenticateSeller(req);
    if (authentication.error) return res.status(authentication.status).json({ error: authentication.error });
    if (!process.env.WITHDRAW_SECRET) return res.status(503).json({ error: 'Withdrawal signing is not configured' });

    const { seller_id, amount, bank_code, account_number, channel_properties } = req.body || {};
    if (!seller_id || !Number.isFinite(amount) || amount <= 0 || !bank_code || !account_number) {
      return res.status(400).json({ error: 'Invalid withdrawal details' });
    }

    const seller = await SellerModel.findById(seller_id, ['id', 'email']);
    if (!seller || seller.email?.toLowerCase() !== authentication.user.email?.toLowerCase()) {
      return res.status(403).json({ error: 'Seller does not match the authenticated account' });
    }

    const balanceData = await FinanceModel.getSellerBalance(seller_id);
    const accountHolderName = channel_properties?.account_holder_name || balanceData.account_holder_name || 'Unknown';
    const timestamp = Date.now();
    const signature = generateSignature(
      { sellerId: seller.id, amount, bankCode: bank_code, accountNumber: account_number, accountHolderName, timestamp },
      process.env.WITHDRAW_SECRET
    );
    return res.json({ timestamp, signature });
  } catch (error) {
    return res.status(500).json({ error: 'Could not sign withdrawal request' });
  }
}

async function withdrawBatch(req, res) {
  const authentication = await authenticateSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ error: authentication.error });
  if (!process.env.WITHDRAW_SECRET) return res.status(503).json({ error: 'Withdrawal processing is not configured' });

  try {
    const { seller_id, amount, bank_code, account_number, channel_properties, timestamp, signature } = req.body;
    if (!seller_id || !Number.isFinite(amount) || amount <= 0 || !bank_code || !account_number || !signature || !/^\d{4,6}$/.test(String(req.body?.pin || ''))) {
      return res.status(400).json({ error: 'Missing required fields for disbursement withdraw' });
    }

    const sellerData = await SellerModel.findById(seller_id, ['id', 'store_name', 'email']);
    if (!sellerData) return res.status(404).json({ error: 'Seller not found' });
    if (sellerData.email?.toLowerCase() !== authentication.user.email?.toLowerCase()) {
      return res.status(403).json({ error: 'Seller does not match the authenticated account' });
    }

    const balanceData = await FinanceModel.getSellerBalance(seller_id);
    if (!balanceData.seller_pin_hash || !(await bcrypt.compare(String(req.body.pin), balanceData.seller_pin_hash))) {
      return res.status(401).json({ error: 'Invalid seller PIN' });
    }
    if (amount > balanceData.withdrawable_balance) {
      return res.status(400).json({
        error: 'Saldo withdrawable tidak mencukupi',
        withdrawable_balance: balanceData.withdrawable_balance,
      });
    }

    const accountHolderName = channel_properties?.account_holder_name || balanceData.account_holder_name || 'Unknown';
    if (!Number.isFinite(timestamp) || Math.abs(Date.now() - timestamp) > 2 * 60 * 1000) {
      return res.status(401).json({ error: 'Withdrawal signature expired' });
    }

    const expectedSignature = generateSignature(
      { sellerId: sellerData.id, amount, bankCode: bank_code, accountNumber: account_number, accountHolderName, timestamp },
      process.env.WITHDRAW_SECRET
    );
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    const receivedBuffer = typeof signature === 'string' ? Buffer.from(signature, 'hex') : Buffer.alloc(0);
    if (receivedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const disbursePayload = {
      external_id: `disb-${sellerData.id}-${timestamp}`,
      amount: Math.round(amount),
      bank_code,
      account_holder_name: accountHolderName,
      account_number,
      description: `Withdraw saldo seller ${sellerData.store_name}`,
    };

    const response = await fetch('https://api.xendit.co/disbursements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${process.env.XENDIT_SECRET_KEY}:`).toString('base64'),
      },
      body: JSON.stringify(disbursePayload),
    });
    const disburseResp = await response.json();
    const dbStatus = mapXenditToDBStatus(disburseResp?.status || 'pending');

    if (disburseResp && (disburseResp.id || disburseResp.external_id)) {
      if (['pending', 'processing', 'success'].includes(dbStatus)) {
        await EscrowLedgerModel.atomicDeductSellerBalance(seller_id, amount, {
          orderId: disbursePayload.external_id,
          metadata: disburseResp ?? {},
          signature,
        });
      }

      await FinanceModel.createSellerWithdrawal({
        seller_id,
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
    return res.status(500).json({ message: 'Gagal memproses withdraw disbursement', error: err.message });
  }
}

async function listWithdrawals(req, res) {
  const authentication: any = await getAuthenticatedSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ message: authentication.error });
  try {
    const { limit = 20, offset = 0, status } = req.query;
    const [withdrawals, transactions] = await Promise.all([
      FinanceModel.listSellerWithdrawals(authentication.seller.id, { limit: Number(limit), offset: Number(offset), status }),
      FinanceModel.listSellerTransactions(authentication.seller.id),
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
  } catch {
    return res.status(500).json({ message: '❌ Gagal mengambil riwayat withdraw.' });
  }
}

async function listTransactions(req, res) {
  const authentication: any = await getAuthenticatedSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ message: authentication.error });
  try {
    const { limit = 20, offset = 0, type } = req.query;
    const data = await FinanceModel.listSellerTransactions(authentication.seller.id, {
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
  } catch {
    return res.status(500).json({ message: '❌ Gagal mengambil riwayat transaksi.' });
  }
}

async function getBalance(req, res) {
  const authentication: any = await getAuthenticatedSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ message: authentication.error });
  try {
    const [balance, ledgerData] = await Promise.all([
      FinanceModel.getSellerBalance(authentication.seller.id),
      EscrowLedgerModel.getSellerBookkeeping(authentication.seller.id, { limit: 50 }).catch(() => ({
        summary: { held_amount: 0, frozen_amount: 0, released_net: 0, refunded_amount: 0, total_fee_paid: 0 },
        escrows: [],
        ledger_entries: [],
      })),
    ]);
    return res.status(200).json({
      balance: {
        total: balance.balance,
        withdrawable: balance.withdrawable_balance,
        bank_code: balance.bank_code,
        account_holder_name: balance.account_holder_name,
        account_number: balance.account_number,
        pending: balance.balance - balance.withdrawable_balance,
        escrow_held: ledgerData.summary?.held_amount || 0,
        escrow_frozen: ledgerData.summary?.frozen_amount || 0,
        released_net_total: ledgerData.summary?.released_net || 0,
        platform_fee_total: ledgerData.summary?.total_fee_paid || 0,
      },
    });
  } catch {
    return res.status(500).json({ message: '❌ Gagal mengambil data balance.' });
  }
}

async function getEscrowLedger(req, res) {
  const authentication: any = await getAuthenticatedSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ message: authentication.error });
  try {
    const { from, to, limit } = req.query || {};
    const data = await EscrowLedgerModel.getSellerBookkeeping(authentication.seller.id, {
      from: from ? String(from) : undefined,
      to: to ? String(to) : undefined,
      limit: limit ? Number(limit) : 200,
    });
    return res.json({
      seller_id: authentication.seller.id,
      store_name: authentication.seller.store_name,
      ...data,
    });
  } catch (err: any) {
    return res.status(500).json({ message: '❌ Gagal memuat buku besar escrow.', error: err.message });
  }
}

function escapeCsvCell(val: unknown): string {
  const s = val == null ? '' : String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

async function exportBookkeeping(req, res) {
  const authentication: any = await getAuthenticatedSeller(req);
  if (authentication.error) return res.status(authentication.status).json({ message: authentication.error });
  try {
    const format = String(req.query?.format || 'csv').toLowerCase();
    const from = req.query?.from ? String(req.query.from) : undefined;
    const to = req.query?.to ? String(req.query.to) : undefined;
    const [balance, ledgerData, transactions] = await Promise.all([
      FinanceModel.getSellerBalance(authentication.seller.id),
      EscrowLedgerModel.getSellerBookkeeping(authentication.seller.id, { from, to, limit: 500 }),
      FinanceModel.listSellerTransactions(authentication.seller.id, { limit: 500, offset: 0 }),
    ]);

    const filteredTx = transactions.filter((tx: any) => {
      if (from && tx.created_at < from) return false;
      if (to && tx.created_at > to) return false;
      return true;
    });

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="pembukuan-${authentication.seller.id.slice(0, 8)}.pdf"`
      );
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      doc.pipe(res);

      doc.fontSize(18).fillColor('#24333C').text('Laporan Pembukuan UMKM — Cihuy Store');
      doc.fontSize(11).fillColor('#475569').text(`Toko: ${authentication.seller.store_name || '-'}`);
      doc.text(`Periode: ${from || 'Awal'} s/d ${to || 'Sekarang'}`);
      doc.text(`Dicetak: ${new Date().toLocaleString('id-ID')}`);
      doc.moveDown(0.8);

      doc.fontSize(12).fillColor('#24333C').text('Ringkasan Saldo & Escrow');
      doc.fontSize(10).fillColor('#1E293B');
      doc.text(`Saldo Dapat Ditarik : Rp ${Number(balance.withdrawable_balance || 0).toLocaleString('id-ID')}`);
      doc.text(`Escrow Ditahan       : Rp ${Number(ledgerData.summary?.held_amount || 0).toLocaleString('id-ID')}`);
      doc.text(`Escrow Dibekukan     : Rp ${Number(ledgerData.summary?.frozen_amount || 0).toLocaleString('id-ID')}`);
      doc.text(`Total Rilis Bersih   : Rp ${Number(ledgerData.summary?.released_net || 0).toLocaleString('id-ID')}`);
      doc.text(`Total Komisi Platform: Rp ${Number(ledgerData.summary?.total_fee_paid || 0).toLocaleString('id-ID')}`);
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#24333C').text('Mutasi Escrow & Transaksi Terbaru');
      doc.moveDown(0.4);
      doc.fontSize(9);

      const rows = ledgerData.escrows.slice(0, 40);
      if (!rows.length) {
        doc.text('Belum ada catatan escrow pada periode ini.');
      } else {
        for (const row of rows) {
          const dt = row.created_at ? new Date(row.created_at).toLocaleDateString('id-ID') : '-';
          doc.text(
            `${dt} | Order #${String(row.order_id || '').slice(0, 8)} | Status: ${String(row.status).toUpperCase()} | Bruto: Rp ${Number(row.gross_amount || 0).toLocaleString('id-ID')} | Fee: Rp ${Number(row.platform_fee_amount || 0).toLocaleString('id-ID')} | Net: Rp ${Number(row.net_seller_amount || 0).toLocaleString('id-ID')}`
          );
        }
      }
      doc.end();
      return;
    }

    const header = [
      'Tanggal',
      'Order ID',
      'Status Escrow',
      'Nominal Bruto',
      'Komisi Platform',
      'Net Seller',
      'Nominal Refund',
      'Metode Pembayaran',
    ];
    const csvRows = [header.join(',')];
    for (const row of ledgerData.escrows) {
      csvRows.push(
        [
          row.created_at || '',
          row.order_id || '',
          row.status || '',
          row.gross_amount ?? 0,
          row.platform_fee_amount ?? 0,
          row.net_seller_amount ?? 0,
          row.refunded_amount ?? 0,
          row.payment_channel || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    if (filteredTx.length) {
      csvRows.push('');
      csvRows.push(['Tanggal Transaksi', 'Tipe', 'Nominal', 'Order/Ref', 'Status'].join(','));
      for (const tx of filteredTx) {
        csvRows.push(
          [tx.created_at || '', tx.type || '', tx.amount ?? 0, tx.order_id || '', 'recorded']
            .map(escapeCsvCell)
            .join(',')
        );
      }
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="pembukuan-${authentication.seller.id.slice(0, 8)}.csv"`
    );
    return res.status(200).send('\uFEFF' + csvRows.join('\n'));
  } catch (err: any) {
    return res.status(500).json({ message: '❌ Gagal mengekspor laporan pembukuan.', error: err.message });
  }
}

async function listBanks(_req, res) {
  try {
    const { CHANNEL_LOGOS, BANK_CODES } = getPaymentChannelMetadata();
    const bankList = Object.entries(BANK_CODES).map(([bankName, code]) => ({
      name: bankName,
      code,
      logo: CHANNEL_LOGOS[bankName] || null,
    }));
    return res.json({ message: '✅ Daftar bank berhasil diambil', total: bankList.length, banks: bankList });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil daftar bank', error: error.message });
  }
}

module.exports = {
  exportBookkeeping,
  getBalance,
  getEscrowLedger,
  listBanks,
  listTransactions,
  listWithdrawals,
  signWithdraw,
  withdrawBatch,
};
