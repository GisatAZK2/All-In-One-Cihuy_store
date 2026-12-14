const cron = require('node-cron');
const axios = require('axios');
const { DateTime } = require('luxon');
const OrderModel = require('../models/OrderModel');
const ProductModel = require('../models/ProductModel');
const DiscountModel = require('../models/DiscountModel');
const FinanceModel = require('../models/FinanceModel');
const SystemModel = require('../models/SystemModel');
const { isDatabaseConfigured } = require('../database/provider');
const { parseJson } = require('../database/sqlUtils');
const { signCryptoPayload } = require('../services/paymentService');

function safeParseImageFirst(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] || null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
      return typeof parsed === 'string' ? parsed : raw;
    } catch {
      return raw;
    }
  }
  return null;
}

async function restoreAutoCancelStock(orderItems = []) {
  const now = DateTime.utc();

  for (const item of orderItems) {
    const rawSource = parseJson(item.discount_source, item.discount_source);
    const source = typeof rawSource === 'object' ? rawSource?.source || 'normal' : rawSource || 'normal';
    const sourceId = typeof rawSource === 'object' ? rawSource?.id || null : null;
    const { quantity, product_id: productId, variant_id: variantId } = item;

    let discountActive = false;

    if (source === 'flash' || source === 'flash_sale') {
      const fsp = await DiscountModel.findFlashSaleProductsByFilter({
        flashSaleId: sourceId || undefined,
      }).then((rows) =>
        rows.find(
          (r) =>
            r.product_id === productId &&
            (variantId ? r.variant_id === variantId : r.variant_id == null) &&
            (!sourceId || r.id === sourceId || r.flash_sale_id === sourceId)
        )
      );
      if (fsp) {
        const fs = await DiscountModel.findFlashSaleById(fsp.flash_sale_id);
        if (fs && fs.status === 'active') {
          const start = fs.start_time instanceof Date ? DateTime.fromJSDate(fs.start_time).toUTC() : DateTime.fromISO(String(fs.start_time)).toUTC();
          const end = fs.end_time instanceof Date ? DateTime.fromJSDate(fs.end_time).toUTC() : DateTime.fromISO(String(fs.end_time)).toUTC();
          discountActive = start <= now && end >= now && fsp.flash_stock != null && fsp.flash_stock >= 0;
        }
      }
      if (discountActive) {
        await DiscountModel.incrementFlashSaleStock({ id: sourceId, productId, variantId, qty: quantity });
        continue;
      }
    } else if (source === 'event') {
      const ep = await DiscountModel.findEventProductEntry({ id: sourceId, productId, variantId });
      if (ep) {
        const ev = await DiscountModel.findEventById(ep.event_id);
        if (ev) {
          const start = ev.start_time instanceof Date ? DateTime.fromJSDate(ev.start_time).toUTC() : DateTime.fromISO(String(ev.start_time)).toUTC();
          const end = ev.end_time instanceof Date ? DateTime.fromJSDate(ev.end_time).toUTC() : DateTime.fromISO(String(ev.end_time)).toUTC();
          discountActive = start <= now && end >= now && ep.event_stock != null && ep.event_stock >= 0;
        }
      }
      if (discountActive) {
        await DiscountModel.incrementEventStock({ id: sourceId, productId, variantId, qty: quantity });
        continue;
      }
    } else if (source === 'store' || source === 'store_discount') {
      const sdItems = await DiscountModel.findStoreDiscountItemsByProductIds([productId]);
      const match = sdItems.find((i) => (variantId ? i.variant_id === variantId : i.variant_id == null));
      if (match?.store_discounts) {
        const start = match.store_discounts.start_time instanceof Date
          ? DateTime.fromJSDate(match.store_discounts.start_time).toUTC()
          : DateTime.fromISO(String(match.store_discounts.start_time)).toUTC();
        const end = match.store_discounts.end_time instanceof Date
          ? DateTime.fromJSDate(match.store_discounts.end_time).toUTC()
          : DateTime.fromISO(String(match.store_discounts.end_time)).toUTC();
        discountActive = start <= now && end >= now && match.stock != null && match.stock >= 0;
      }
      if (discountActive) {
        await DiscountModel.incrementStoreDiscountStock({ id: sourceId, productId, variantId, qty: quantity });
        continue;
      }
    }

    if (variantId) {
      await ProductModel.incrementVariantStock(variantId, quantity);
    } else {
      await ProductModel.incrementProductStock(productId, quantity);
    }
  }
}

async function autoCancelOrders(orders = [], reason) {
  if (!orders?.length) return 0;

  const lastHash = await SystemModel.getFlag('last_auto_cancel_hash');
  const currentHash = signCryptoPayload(orders.map((o) => o.id).sort());
  if (lastHash === currentHash) {
    return 0;
  }

  await SystemModel.setFlag('last_auto_cancel_hash', currentHash);

  const sendUrl = process.env.SEND_SERVICE_URL || process.env.SEND_URL;

  for (const order of orders) {
    try {
      await OrderModel.updateById(order.id, {
        status: 'dibatalkan',
        cancel_reason: reason,
        refund_requested: order.payment_status === 'paid',
      });

      const orderItems = order.order_items?.length
        ? order.order_items
        : await OrderModel.findOrderItems([order.id]);

      await restoreAutoCancelStock(orderItems);

      if (order.payment_status === 'paid') {
        const netAmount = Number(order.total_price || 0);
        if (netAmount > 0 && order.buyer?.id) {
          await FinanceModel.mintUserBalance(order.buyer.id, netAmount, {
            orderId: order.id,
            metadata: { source: 'auto_cancel_refund' },
          });
        }

        if (order.payment_method === 'balance' && netAmount > 0 && order.seller?.id) {
          try {
            await FinanceModel.withdrawSellerBalance(order.seller.id, netAmount, {
              orderId: order.id,
              deductWithdrawable: true,
              metadata: { source: 'auto_cancel_refund_debit' },
            });
          } catch (debitErr) {
            console.error(`❌ Failed debit seller balance for order ${order.id}:`, debitErr.message);
          }
        }

        await OrderModel.updateById(order.id, {
          refund_status: 'completed',
          refunded_at: new Date().toISOString(),
          refund_requested: false,
        });
      }

      if (sendUrl) {
        const productIds = [...new Set<any>(orderItems.map((i) => i.product_id))];
        const variantIds = orderItems.map((i) => i.variant_id).filter(Boolean);
        const [products, variants] = await Promise.all([
          ProductModel.findByIds(productIds, ['id', 'product_name', 'product_image_url']),
          ProductModel.findVariantsByIds(variantIds),
        ]);
        const pMap = new Map<any, any>(products.map((p) => [p.id, p]));
        const vMap = new Map<any, any>(variants.map((v) => [v.id, v]));

        const productDetails = orderItems.map((item) => {
          const prod = pMap.get(item.product_id);
          const variant = item.variant_id ? vMap.get(item.variant_id) : null;
          return {
            product_name: prod?.product_name || 'Unknown Product',
            variant_name: variant?.variant_name || null,
            quantity: item.quantity,
            total_price: Number(item.price_per_item || 0) * Number(item.quantity || 0),
            product_image_url: variant?.variant_image_url || safeParseImageFirst(prod?.product_image_url),
            discount_source: item.discount_source,
          };
        });

        axios
          .post(`${sendUrl}/send-email-order`, {
            order_id: order.id,
            products: productDetails,
            buyer_email: order.buyer?.email,
            seller_email: order.seller?.email,
            buyer_username: order.buyer?.username,
            pickup_method: order.pickup_method,
            new_status: 'dibatalkan',
            cancel_reason: reason,
            ...(order.payment_status === 'paid' && {
              refund_amount: order.total_price,
              refund_status: 'completed',
            }),
          })
          .catch((err) => console.error(`❌ Failed to send email for order ${order.id}:`, err.message));
      }
    } catch (err) {
      console.error(`❌ Error processing order ${order.id}:`, err.message);
    }
  }

  return orders.length;
}

async function runAutoCancelJob() {
  if (!isDatabaseConfigured()) return 0;

  const { expiredUnconfirmed, expiredPickup, expiredDelivery, expiredPayments } =
    await OrderModel.findPendingAutoCancelBatches(new Date().toISOString());

  let canceledCount = 0;
  canceledCount += await autoCancelOrders(
    expiredUnconfirmed,
    '❌ Batal otomatis karena seller tidak menerima order dalam batas waktu.'
  );
  canceledCount += await autoCancelOrders(
    expiredPickup,
    '❌ Batal otomatis karena melewati batas waktu pengambilan.'
  );
  canceledCount += await autoCancelOrders(
    expiredDelivery,
    '❌ Batal otomatis karena melewati batas waktu pengiriman.'
  );
  canceledCount += await autoCancelOrders(
    expiredPayments,
    '❌ Batal otomatis karena pembayaran kadaluarsa.'
  );

  if (canceledCount > 0) {
    console.log(`⚡ Auto-cancel total ${canceledCount} pesanan.`);
  }
  return canceledCount;
}

let scheduled = false;

function startAutoCancelCron() {
  if (scheduled) return;
  scheduled = true;
  cron.schedule('*/1 * * * *', async () => {
    try {
      await runAutoCancelJob();
    } catch (err) {
      console.error('❌ Auto-cancel job error:', err.message);
    }
  });
}

module.exports = { startAutoCancelCron, runAutoCancelJob, autoCancelOrders };
