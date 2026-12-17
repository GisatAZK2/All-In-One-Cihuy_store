const axios = require('axios');
const EscrowLedgerModel = require('../models/EscrowLedgerModel');
const FinanceModel = require('../models/FinanceModel');
const NotificationModel = require('../models/NotificationModel');
const OrderModel = require('../models/OrderModel');
const { getMidtransTransactionStatus, mapMidtransToDBStatus } = require('../services/paymentService');

async function handlePaymentWebhook(req, res) {
  try {
    const orderId = String(req.body?.order_id || '');
    const match = orderId.match(/^order-([0-9a-f-]{36})$/i);
    if (!match) return res.status(400).send('invalid order_id');

    // Fetch the transaction from Midtrans with the server key; never trust webhook fields alone.
    const transaction = await getMidtransTransactionStatus(orderId);
    if (transaction.order_id !== orderId) return res.status(400).send('order_id mismatch');

    const order = await OrderModel.findById(match[1], { includeRelations: true });
    if (!order) return res.status(404).send('order not found');
    if (Math.round(Number(transaction.gross_amount)) !== Math.round(Number(order.total_price))) {
      return res.status(400).send('amount mismatch');
    }

    const status = mapMidtransToDBStatus(transaction);
    if (status === 'success') {
      if (order.payment_status === 'paid') return res.status(200).send('already processed');
      const confirmDeadline = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
      await OrderModel.updateById(match[1], {
        payment_status: 'paid',
        confirm_deadline: confirmDeadline,
        escrow_status: 'held',
        payment_channel: order.payment_channel || transaction.payment_type || 'midtrans',
      });

      const sellerId = order.seller_id;
      const amount = Number(order.total_price || 0);
      if (amount > 0 && sellerId) {
        await EscrowLedgerModel.createEscrowHoldForOrder({
          orderId: match[1],
          buyerId: order.user_id,
          sellerId,
          grossAmount: amount,
          paymentChannel: order.payment_channel || transaction.payment_type || 'midtrans',
        });
        NotificationModel.create({
          recipientType: 'seller',
          recipientId: sellerId,
          title: 'Pembayaran Diterima (Dana Ditahan Escrow)',
          message: `Pembayaran Midtrans order #${match[1].slice(0, 8)} sebesar Rp ${amount.toLocaleString('id-ID')} sudah dikonfirmasi.`,
          category: 'order',
          linkUrl: '/seller/orders',
          metadata: { order_id: match[1], gross_amount: amount },
        }).catch(() => {});
      }

      if (process.env.SEND_SERVICE_URL) {
        axios.post(`${process.env.SEND_SERVICE_URL}/send-email-order`, {
          order_id: match[1],
          buyer_email: order.buyer?.email,
          seller_email: order.seller?.email,
          buyer_username: order.buyer?.username,
          new_status: 'paid',
        }).catch((error) => console.error('Failed to send payment email:', error.message));
      }
    } else if (status === 'expired' || status === 'failed' || status === 'cancelled') {
      if (order.payment_status !== 'paid') {
        await OrderModel.updateById(match[1], {
          payment_status: status,
          ...(status === 'expired' ? { status: 'dibatalkan', refund_requested: false } : {}),
        });
      }
    }

    return res.status(200).send('OK');
  } catch (error) {
    const statusCode = error.response?.status;
    if (statusCode === 401 || statusCode === 403) {
      console.error('Midtrans status verification credentials are invalid');
      return res.status(503).send('payment verification unavailable');
    }
    console.error('Midtrans webhook verification failed:', error.message);
    return res.status(500).send('Error');
  }
}

async function handleWithdrawWebhook(_req, res) {
  return res.status(410).json({
    message: 'Pencairan saldo seller tidak disediakan oleh integrasi pembayaran Midtrans ini.',
  });
}

module.exports = { handlePaymentWebhook, handleWithdrawWebhook };
