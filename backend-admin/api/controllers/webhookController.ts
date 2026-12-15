const axios = require('axios');
const EscrowLedgerModel = require('../models/EscrowLedgerModel');
const FinanceModel = require('../models/FinanceModel');
const NotificationModel = require('../models/NotificationModel');
const OrderModel = require('../models/OrderModel');
const { generateSignature, mapXenditToDBStatus } = require('../services/paymentService');

const WITHDRAW_SECRET = process.env.WITHDRAW_SECRET || 'please_set_a_real_withdraw_secret_in_env';

async function handlePaymentWebhook(req, res) {
  try {
    const { external_id, status } = req.body;
    if (!external_id) return res.status(400).send('missing external_id');

    const orderId = external_id.replace(/^order-/, '');
    if (!orderId || orderId.length < 36) return res.status(400).send('invalid external_id');

    const order = await OrderModel.findById(orderId, { includeRelations: true });
    if (!order) return res.status(500).send('error fetching order');

    const sellerId = order.seller_id;
    const netToSeller = Number(order.total_price ?? 0);

    if (status === 'PAID') {
      const confirmDeadline = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
      await OrderModel.updateById(orderId, {
        payment_status: 'paid',
        confirm_deadline: confirmDeadline,
        escrow_status: 'held',
      });

      if (netToSeller > 0 && sellerId) {
        await EscrowLedgerModel.createEscrowHoldForOrder({
          orderId,
          buyerId: order.user_id,
          sellerId,
          grossAmount: netToSeller,
          paymentChannel: order.payment_channel || 'xendit',
        });
        NotificationModel.create({
          recipientType: 'seller',
          recipientId: sellerId,
          title: 'Pembayaran Diterima (Dana Ditahan Escrow)',
          message: `Pembayaran Xendit order #${orderId.slice(0, 8)} sebesar Rp ${netToSeller.toLocaleString('id-ID')} sudah masuk ke rekening escrow.`,
          category: 'order',
          linkUrl: '/seller/orders',
          metadata: { order_id: orderId, gross_amount: netToSeller },
        }).catch(() => {});
      }

      if (process.env.SEND_SERVICE_URL) {
        axios
          .post(`${process.env.SEND_SERVICE_URL}/send-email-order`, {
            order_id: orderId,
            buyer_email: order.buyer?.email,
            seller_email: order.seller?.email,
            buyer_username: order.buyer?.username,
            new_status: 'paid',
          })
          .catch((err) => console.error('❌ Failed to send payment email:', err.message));
      }
    } else if (status === 'EXPIRED') {
      await OrderModel.updateById(orderId, {
        payment_status: 'expired',
        status: 'dibatalkan',
        refund_requested: true,
      });

      if (order.payment_status === 'paid' && netToSeller > 0 && sellerId) {
        try {
          const refundedEscrow = await EscrowLedgerModel.refundEscrowToBuyer(orderId, netToSeller);
          if (!refundedEscrow || refundedEscrow.skipped) {
            await FinanceModel.withdrawSellerBalance(sellerId, netToSeller, {
              orderId,
              metadata: { source: 'expired_payment_refund_debit' },
            });
            await FinanceModel.mintUserBalance(order.buyer.id, netToSeller, {
              orderId,
              metadata: { source: 'expired_payment_refund_credit' },
            });
          }
          await OrderModel.updateById(orderId, {
            refund_status: 'completed',
            refunded_at: new Date().toISOString(),
            refund_requested: false,
            escrow_status: 'refunded',
          });
        } catch {
          await OrderModel.updateById(orderId, { refund_status: 'failed', refund_requested: true });
        }
      }

      if (process.env.SEND_SERVICE_URL) {
        axios
          .post(`${process.env.SEND_SERVICE_URL}/send-email-order`, {
            order_id: orderId,
            buyer_email: order.buyer?.email,
            seller_email: order.seller?.email,
            buyer_username: order.buyer?.username,
            new_status: 'dibatalkan',
            cancel_reason: '❌ Payment expired',
          })
          .catch((err) => console.error('❌ Failed to send expiration email:', err.message));
      }
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('❌ Webhook error:', err?.message || err);
    return res.status(500).send('Error');
  }
}

async function handleWithdrawWebhook(req, res) {
  try {
    const payload = req.body;
    const { id, external_id, status } = payload;
    if (!external_id) return res.status(400).send('Missing external_id');

    const found = await FinanceModel.findWithdrawalByExternalId(external_id);
    if (!found) return res.status(404).send('Withdraw record not found');

    const { table, record: withdrawData } = found;
    const dbStatus = mapXenditToDBStatus(status);
    await FinanceModel.updateWithdrawalById(table, withdrawData.id, {
      status: dbStatus,
      metadata: payload,
      xendit_disbursement_id: id,
    });

    if (dbStatus === 'success') {
      if (table === 'seller_withdrawals') {
        await FinanceModel.recordSellerTransaction({
          sellerId: withdrawData.seller_id,
          amount: -withdrawData.amount,
          type: 'withdrawal',
          orderId: withdrawData.id,
          signature: generateSignature(payload, WITHDRAW_SECRET),
          metadata: payload,
        });
      } else {
        await FinanceModel.recordUserTransaction({
          userId: withdrawData.user_id,
          amount: -withdrawData.amount,
          type: 'withdrawal',
          orderId: withdrawData.id,
          signature: generateSignature(payload, WITHDRAW_SECRET),
          metadata: payload,
        });
      }
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('❌ Withdraw webhook error:', err.message);
    return res.status(500).send('Error');
  }
}

module.exports = { handlePaymentWebhook, handleWithdrawWebhook };
