const axios = require('axios');
const NodeCache = require('node-cache');
const { DateTime } = require('luxon');
const OrderModel = require('../../models/OrderModel');
const ProductModel = require('../../models/ProductModel');
const DiscountModel = require('../../models/DiscountModel');
const FinanceModel = require('../../models/FinanceModel');
const { parseJson } = require('../../database/sqlUtils');
const { parseSellerCookie } = require('../../utils/sessionHelper');

const orderCache = new NodeCache({ stdTTL: 30, checkperiod: 60 });

function safeParseImageUrl(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] || null;
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
      return typeof parsed === 'string' ? parsed : data;
    } catch {
      return data;
    }
  }
  return null;
}

function buildOrderItemsView(orderItems = [], detailItems = []) {
  const orderItemMap: Record<string, any> = {};
  const qtyByOrder: Record<string, any> = {};

  orderItems.forEach((oi) => {
    const key = `${oi.order_id}-${oi.product_id}-${oi.variant_id ?? 'null'}`;
    orderItemMap[key] = { id: oi.id, quantity: oi.quantity ?? 0 };
    qtyByOrder[oi.order_id] = (qtyByOrder[oi.order_id] || 0) + Number(oi.quantity || 0);
  });

  const itemsByOrder: Record<string, any> = {};
  detailItems.forEach((item) => {
    if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
    const key = `${item.order_id}-${item.product_id}-${item.variant_id ?? 'null'}`;
    const match = orderItemMap[key] || { id: null, quantity: 0 };

    itemsByOrder[item.order_id].push({
      order_item_id: item.order_item_id,
      orderItemId: match.id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_image_url: safeParseImageUrl(item.product_image_url),
      quantity: match.quantity,
      price_per_item: item.variant_final_price ?? item.final_price ?? item.product_price,
      discount_percentage: item.variant_discount_percentage ?? item.discount_percentage ?? 0,
      variant: item.variant_id
        ? {
            id: item.variant_id,
            variant_name: item.variant_name,
            variant_image_url: item.variant_image_url,
            variant_price: item.variant_price,
            variant_final_price: item.variant_final_price,
            variant_discount_percentage: item.variant_discount_percentage,
          }
        : null,
    });
  });

  return { itemsByOrder, qtyByOrder };
}

function formatOrderAddresses(order, { omitSellerOnKedua = false, includeCanProcessRule = 'all' } = {}) {
  let buyerInfo = null;
  let buyerFullAddress = null;
  let sellerData = null;
  let sellerFullAddress = null;

  if (order.buyer_address) {
    buyerInfo = parseJson(order.buyer_address, order.buyer_address);
    if (buyerInfo && typeof buyerInfo === 'object') {
      const {
        alamat_lengkap = '',
        kelurahan = '',
        kecamatan = '',
        kota_kabupaten = '',
        provinsi = '',
        kode_pos = '',
      } = buyerInfo;
      buyerFullAddress = [alamat_lengkap, kelurahan, kecamatan, kota_kabupaten, provinsi, kode_pos]
        .filter(Boolean)
        .join(', ');
    }
  }

  if (order.seller_address) {
    sellerData = parseJson(order.seller_address, order.seller_address);
    if (sellerData && typeof sellerData === 'object') {
      const { store_address = '', kelurahan = '', kecamatan = '', kota_kabupaten = '', provinsi = '' } = sellerData;
      sellerFullAddress = [store_address, kelurahan, kecamatan, kota_kabupaten, provinsi].filter(Boolean).join(', ');
    }
  }

  const canProcess =
    includeCanProcessRule === 'paidOnly'
      ? order.payment_status === 'paid'
      : order.payment_status === 'paid' ||
        order.payment_channel === 'cod' ||
        order.payment_channel === 'balance';

  return {
    buyerInfo: buyerInfo || null,
    buyerFullAddress: buyerFullAddress || null,
    sellerData: sellerData || null,
    sellerFullAddress: sellerFullAddress || null,
    omitSeller: omitSellerOnKedua && order.pickup_method === 'kedua',
    canProcess,
  };
}

function projectSellerOrder(order) {
  return {
    id: order.id,
    created_at: order.created_at,
    total_price: order.total_price,
    delivery_fee: order.delivery_fee,
    status: order.status,
    pickup_method: order.pickup_method,
    confirm_deadline: order.confirm_deadline,
    buyer_address: order.buyer_address,
    seller_address: order.seller_address,
    payment_status: order.payment_status,
    payment_channel: order.payment_channel,
  };
}

async function listOrdersByFilter(req, res, { cacheKeyPrefix, status = null, excludeStatuses = null, emptyMsg, okMsg, cacheMsg, omitSellerOnKedua = false, paidOnlyCanProcess = false }) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller.' });
    }

    const cacheKey = `${cacheKeyPrefix}:${sellerInfo.id}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: cacheMsg, orders: cached });
    }

    const ordersData = await OrderModel.findBySeller(sellerInfo.id, { status, excludeStatuses });
    const orderIds = ordersData.map((o) => o.id);
    if (!orderIds.length) {
      return res.status(200).json({ message: emptyMsg, orders: [] });
    }

    const [orderItems, detailItems] = await Promise.all([
      OrderModel.findOrderItems(orderIds),
      OrderModel.findOrderDetailsItems(orderIds),
    ]);

    const { itemsByOrder, qtyByOrder } = buildOrderItemsView(orderItems, detailItems);

    const orders = ordersData.map((raw) => {
      const order = projectSellerOrder(raw);
      const addr = formatOrderAddresses(order, {
        omitSellerOnKedua,
        includeCanProcessRule: paidOnlyCanProcess ? 'paidOnly' : 'all',
      });

      return {
        ...order,
        order_items: itemsByOrder[order.id] || [],
        total_quantity: qtyByOrder[order.id] || 0,
        buyer_info: addr.buyerInfo,
        buyer_full_address: addr.buyerFullAddress,
        ...(addr.omitSeller
          ? {}
          : {
              seller_info: addr.sellerData,
              seller_full_address: addr.sellerFullAddress,
            }),
        can_process: addr.canProcess,
      };
    });

    orderCache.set(cacheKey, orders);
    return res.status(200).json({ message: okMsg, orders });
  } catch (err) {
    console.error(`❌ Server error (${cacheKeyPrefix}):`, err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getAllSellerOrders(req, res) {
  return listOrdersByFilter(req, res, {
    cacheKeyPrefix: 'orders:seller:list',
    excludeStatuses: ['dibatalkan', 'diterima oleh pembeli'],
    emptyMsg: '✅ Tidak ada order.',
    okMsg: '✅ Daftar order seller berhasil diambil.',
    cacheMsg: '✅ Daftar order seller berhasil diambil (cache).',
    omitSellerOnKedua: true,
    paidOnlyCanProcess: false,
  });
}

async function getCancelledSellerOrders(req, res) {
  return listOrdersByFilter(req, res, {
    cacheKeyPrefix: 'orders:seller:cancelled',
    status: 'dibatalkan',
    emptyMsg: '✅ Tidak ada order dibatalkan.',
    okMsg: '✅ Daftar order dibatalkan seller berhasil diambil.',
    cacheMsg: '✅ Daftar order dibatalkan seller berhasil diambil (cache).',
    omitSellerOnKedua: false,
    paidOnlyCanProcess: true,
  });
}

async function getCompletedSellerOrders(req, res) {
  return listOrdersByFilter(req, res, {
    cacheKeyPrefix: 'orders:seller:completed',
    status: 'diterima oleh pembeli',
    emptyMsg: '✅ Tidak ada order diterima.',
    okMsg: '✅ Daftar order diterima seller berhasil diambil.',
    cacheMsg: '✅ Daftar order diterima seller berhasil diambil (cache).',
    omitSellerOnKedua: false,
    paidOnlyCanProcess: true,
  });
}

async function getSellerOrderById(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller.' });
    }

    const { orderId } = req.params;
    const cacheKey = `order:seller:${sellerInfo.id}:${orderId}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: '✅ Detail order seller berhasil diambil (cache).', order: cached });
    }

    const rawOrder = await OrderModel.findById(orderId, { sellerId: sellerInfo.id });
    if (!rawOrder) {
      return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    }

    const orderData = projectSellerOrder(rawOrder);
    const [orderItems, detailItems] = await Promise.all([
      OrderModel.findOrderItems([orderId]),
      OrderModel.findOrderDetailsItems([orderId]),
    ]);

    const { itemsByOrder, qtyByOrder } = buildOrderItemsView(orderItems, detailItems);
    const addr = formatOrderAddresses(orderData, { omitSellerOnKedua: true, includeCanProcessRule: 'all' });

    const orderResult = {
      ...orderData,
      order_items: itemsByOrder[orderId] || [],
      total_quantity: qtyByOrder[orderId] || 0,
      buyer_info: addr.buyerInfo,
      buyer_full_address: addr.buyerFullAddress,
      ...(addr.omitSeller
        ? {}
        : {
            seller_info: addr.sellerData,
            seller_full_address: addr.sellerFullAddress,
          }),
      can_process: addr.canProcess,
    };

    orderCache.set(cacheKey, orderResult);
    return res.status(200).json({ message: '✅ Detail order seller berhasil diambil.', order: orderResult });
  } catch (err) {
    console.error('❌ Server error (seller/:orderId):', err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function restoreOrderItemsStock(orderItems = []) {
  for (const item of orderItems) {
    const discountSource = parseJson(item.discount_source, item.discount_source || {});
    const source = discountSource?.source || 'normal';
    const sourceId = discountSource?.id || null;
    const { quantity, product_id: productId, variant_id: variantId } = item;

    if (source === 'flash_sale') {
      await DiscountModel.incrementFlashSaleStock({ id: sourceId, productId, variantId, qty: quantity });
    } else if (source === 'event') {
      await DiscountModel.incrementEventStock({ id: sourceId, productId, variantId, qty: quantity });
    } else if (source === 'store_discount') {
      await DiscountModel.incrementStoreDiscountStock({ id: sourceId, productId, variantId, qty: quantity });
    } else if (variantId) {
      await ProductModel.incrementVariantStock(variantId, quantity);
    } else {
      await ProductModel.incrementProductStock(productId, quantity);
    }
  }
}

function determineNewStatus(order, action) {
  const now = DateTime.now().setZone('Asia/Jakarta');
  const payload: Record<string, any> = {};
  let status = '';

  if (action === 'accept') {
    if (
      (order.payment_method === 'digital' || order.payment_method === 'balance') &&
      order.status !== 'processing' &&
      order.payment_status !== 'paid'
    ) {
      throw new Error("⚠️ Order dengan pembayaran digital atau balance hanya bisa diterima dari status 'paid'.");
    }
    if (order.payment_method === 'cod' && order.status !== 'pending') {
      throw new Error("⚠️ Order dengan pembayaran COD hanya bisa diterima dari status 'pending'.");
    }
    status = 'sedang di kemas';
    payload.confirm_deadline = null;
  } else if (action === 'cancel') {
    status = 'dibatalkan';
    payload.cancel_reason = '❌ Dibatalkan oleh seller.';
    if (order.payment_status === 'paid' && order.payment_method !== 'cod') {
      payload.refund_requested = true;
    }
  } else if (order.pickup_method === 'diambil') {
    if (action === 'ready') {
      status = 'siap di ambil';
      payload.pickup_deadline = now.plus({ hours: 12 }).toISO();
    } else if (action === 'complete') {
      status = 'diterima';
      payload.confirm_by_buyers_deadline = now.plus({ hours: 5 }).toISO();
    }
  } else if (order.pickup_method === 'diantar') {
    if (action === 'ship') {
      status = 'sedang di antar';
      payload.delivery_deadline = now.plus({ hours: 12 }).toISO();
    } else if (action === 'complete') {
      status = 'diterima';
      payload.confirm_by_buyers_deadline = now.plus({ hours: 5 }).toISO();
    }
  }

  if (!status) {
    throw new Error(`⚠️ Aksi '${action}' tidak valid untuk pickup method '${order.pickup_method}'.`);
  }

  return { status, payload };
}

function validateStatusFlow(currentStatus, newStatus) {
  const statusFlow = {
    pending: ['sedang di kemas', 'dibatalkan'],
    processing: ['sedang di kemas', 'dibatalkan'],
    'sedang di kemas': ['siap di ambil', 'sedang di antar', 'dibatalkan'],
    'siap di ambil': ['diterima', 'dibatalkan'],
    'sedang di antar': ['diterima', 'dibatalkan'],
  };
  return Boolean(statusFlow[currentStatus]?.includes(newStatus));
}

async function handleOrderCompletion(sellerId, orderId, order) {
  try {
    if (order.payment_method && order.payment_method.toLowerCase() === 'cod') {
      return;
    }

    const currentBalance = await FinanceModel.getSellerBalance(sellerId);
    const grossAmount = Number(order.total_price || 0);
    const netToSeller = grossAmount;
    const newTotalBalance = Number(currentBalance.balance || 0);
    const newWithdrawableBalance = Number(currentBalance.withdrawable_balance || 0) + netToSeller;

    await FinanceModel.upsertSellerBalance(sellerId, {
      balance: newTotalBalance,
      withdrawable_balance: newWithdrawableBalance,
    });

    await FinanceModel.recordSellerTransaction({
      sellerId,
      amount: netToSeller,
      type: 'move_to_withdrawable',
      orderId,
      metadata: {
        source: 'order_completed',
        grossAmount,
        action: 'released_to_withdrawable',
      },
    });
  } catch (balanceErr) {
    console.error('❌ Balance movement error:', balanceErr.message);
  }
}

async function fetchProductEmailDetails(items = []) {
  if (!items.length) return [];
  const productIds = [...new Set<any>(items.map((i) => i.product_id))];
  const variantIds = items.map((i) => i.variant_id).filter(Boolean);

  const [products, variants] = await Promise.all([
    ProductModel.findByIds(productIds, ['id', 'product_name', 'product_image_url', 'stock']),
    ProductModel.findVariantsByIds(variantIds),
  ]);

  const productMap = new Map<any, any>(products.map((p) => [p.id, p]));
  const variantMap = new Map<any, any>(variants.map((v) => [v.id, v]));

  return items.map((item) => {
    const product = productMap.get(item.product_id);
    const variant = variantMap.get(item.variant_id);
    return {
      product_name: product?.product_name || 'Unknown Product',
      variant_name: variant?.variant_name || null,
      quantity: item.quantity,
      total_price: Number(item.price_per_item || 0) * Number(item.quantity || 0),
      product_image_url:
        variant?.variant_image_url || safeParseImageUrl(product?.product_image_url) || null,
      discount_source: item.discount_source,
    };
  });
}

async function updateOrderStatus(req, res) {
  const startTime = Date.now();

  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller.' });
    }

    const orderId = req.params.id;
    const { action } = req.body;
    if (!action) {
      return res.status(400).json({ message: '⚠️ Aksi tidak boleh kosong.' });
    }

    const order = await OrderModel.findById(orderId, {
      sellerId: sellerInfo.id,
      includeRelations: true,
    });
    if (!order) {
      return res.status(404).json({ message: '❌ Order tidak ditemukan atau bukan milik seller.' });
    }

    if (!order.buyer?.id) {
      return res.status(400).json({ message: '❌ Order tidak memiliki informasi pembeli.' });
    }

    const orderItems = await OrderModel.findOrderItems([orderId]);
    const productDetails = await fetchProductEmailDetails(orderItems);

    let newStatus;
    let updatePayload;
    try {
      const determined = determineNewStatus(order, action);
      newStatus = determined.status;
      updatePayload = determined.payload;
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    if (order.status === newStatus) {
      return res.status(200).json({
        message: `⚠️ Order sudah dalam status '${newStatus}'.`,
        order,
      });
    }

    if (!validateStatusFlow(order.status, newStatus)) {
      return res.status(400).json({
        message: `⚠️ Tidak bisa berpindah dari '${order.status}' ke '${newStatus}' secara langsung.`,
      });
    }

    updatePayload.status = newStatus;
    updatePayload.updated_at = DateTime.now().setZone('Asia/Jakarta').toISO();
    if (order.seller) {
      updatePayload.seller_address = {
        store_name: order.seller.store_name,
        store_address: order.seller.store_address,
        kelurahan: order.seller.kelurahan,
        kecamatan: order.seller.kecamatan,
        kabupaten: order.seller.kabupaten,
        provinsi: order.seller.provinsi,
        latitude: order.seller.latitude,
        longitude: order.seller.longitude,
      };
    }

    const updatedOrder = await OrderModel.updateById(orderId, updatePayload, {
      includeRelations: true,
    });

    if (!updatedOrder) {
      return res.status(500).json({ message: '❌ Gagal update status order.' });
    }

    if (newStatus === 'diterima') {
      await handleOrderCompletion(updatedOrder.seller?.id || sellerInfo.id, orderId, updatedOrder);
    }

    if (
      newStatus === 'dibatalkan' &&
      updatedOrder.payment_status === 'paid' &&
      updatedOrder.payment_method !== 'cod'
    ) {
      const netAmount = Number(updatedOrder.total_price ?? 0);
      if (netAmount > 0) {
        try {
          await FinanceModel.withdrawSellerBalance(updatedOrder.seller?.id || sellerInfo.id, netAmount, {
            orderId: updatedOrder.id,
            metadata: { source: 'seller_cancel_refund_debit' },
          });
          await FinanceModel.mintUserBalance(updatedOrder.buyer.id, netAmount, {
            orderId: updatedOrder.id,
            metadata: { source: 'seller_cancel_refund_credit' },
          });
          await OrderModel.updateById(updatedOrder.id, {
            refund_status: 'completed',
            refunded_at: new Date().toISOString(),
            refund_requested: false,
          });
          updatedOrder.refund_status = 'completed';
        } catch (refundErr) {
          console.error(`❌ Refund failed for order ${orderId}:`, refundErr.message);
          await OrderModel.updateById(updatedOrder.id, {
            refund_status: 'failed',
            refund_requested: true,
          });
          return res.status(500).json({ message: '❌ Gagal memproses refund.', error: refundErr.message });
        }
      }
    }

    if (newStatus === 'dibatalkan') {
      try {
        await restoreOrderItemsStock(orderItems);
      } catch (stockErr) {
        console.error(`❌ Stock restoration failed for order ${orderId}:`, stockErr.message);
        return res.status(500).json({ message: '❌ Gagal mengembalikan stok.', error: stockErr.message });
      }
    }

    if (newStatus === 'diterima') {
      try {
        await OrderModel.incrementTerjual(orderId);
      } catch (terjualErr) {
        console.warn('⚠️ Gagal update terjual:', terjualErr.message);
      }
    }

    orderCache.del([
      `orders:seller:list:${sellerInfo.id}`,
      `orders:seller:cancelled:${sellerInfo.id}`,
      `orders:seller:completed:${sellerInfo.id}`,
      `order:seller:${sellerInfo.id}:${orderId}`,
    ]);

    const pdfAvailable =
      (newStatus === 'sedang di kemas' || newStatus === 'siap di ambil' || newStatus === 'diterima') &&
      order.pickup_method === 'diambil';

    const emailServiceBase = process.env.SEND_URL || process.env.SEND_SERVICE_URL;
    if (emailServiceBase) {
      const emailPayload = {
        order_id: orderId,
        products: productDetails,
        buyer_email: updatedOrder.buyer?.email,
        seller_email: updatedOrder.seller?.email,
        buyer_username: updatedOrder.buyer?.username,
        seller_username: sellerInfo.username,
        pickup_method: order.pickup_method,
        new_status: newStatus,
        seller_address: updatePayload.seller_address,
        cancel_reason: updatePayload.cancel_reason || null,
        total_price: updatedOrder.total_price,
        delivery_fee: updatedOrder.delivery_fee,
        buyer_address: updatedOrder.buyer_address,
        updated_at: updatedOrder.updated_at,
        created_at: updatedOrder.created_at,
        ...(newStatus === 'dibatalkan' &&
          updatedOrder.refund_status === 'completed' &&
          updatedOrder.payment_method !== 'cod' && {
            refund_amount: updatedOrder.total_price,
            refund_status: 'completed',
          }),
      };
      axios.post(`${emailServiceBase}/send-email-order`, emailPayload).catch((emailErr) => {
        console.error('❌ [EMAIL] Failed to send email:', emailErr.response?.data || emailErr.message);
      });
    }

    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    return res.status(200).json({
      message: `✅ Status order berhasil diubah ke '${newStatus}'`,
      order: updatedOrder,
      processing_time: `${processingTime}s`,
      ...(pdfAvailable && { pdf_available: true }),
    });
  } catch (err) {
    console.error('❌ Server Error:', err);
    return res.status(500).json({
      message: '❌ Terjadi kesalahan server.',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
    });
  }
}

async function verifyPod(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login seller terlebih dahulu.' });
    const order = await OrderModel.findById(req.params.id);
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    if (String(order.seller_id) !== String(sellerInfo.id)) {
      return res.status(403).json({ message: '❌ Tidak punya akses ke order ini.' });
    }

    const { qr_token, delivery_proof_url } = req.body || {};
    if (qr_token && order.pickup_qr_token && String(qr_token).trim() !== String(order.pickup_qr_token).trim()) {
      return res.status(400).json({ message: '⚠️ Token QR serah terima tidak cocok.' });
    }

    let proofUrl = delivery_proof_url || order.delivery_proof_url || null;
    if (req.file) {
      const { uploadFile } = require('../../services/storageService');
      proofUrl = await uploadFile({
        bucket: 'pod',
        filePath: `${order.id}/pod-${Date.now()}.jpg`,
        buffer: req.file.buffer,
        contentType: req.file.mimetype || 'image/jpeg',
        upsert: true,
      });
    }

    const now = new Date().toISOString();
    const updated = await OrderModel.updateById(order.id, {
      status: 'diterima',
      delivery_proof_url: proofUrl,
      pod_verified_at: now,
      confirm_by_buyers_deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: now,
    });

    const NotificationModel = require('../../models/NotificationModel');
    if (order.user_id) {
      NotificationModel.create({
        recipientType: 'buyer',
        recipientId: order.user_id,
        title: 'Pesanan Diserahkan (POD Terverifikasi)',
        message: `Pesanan #${order.id.slice(0, 8)} telah diverifikasi serah terimanya. Silakan konfirmasi penerimaan untuk menyelesaikan order.`,
        category: 'order',
        linkUrl: '/pesanan',
        metadata: { order_id: order.id, proof_url: proofUrl },
      }).catch(() => {});
    }

    return res.json({
      message: '✅ Bukti Serah Terima (POD) berhasil diverifikasi.',
      order: updated,
    });
  } catch (err: any) {
    return res.status(500).json({ message: '❌ Gagal verifikasi POD.', error: err.message });
  }
}

module.exports = {
  getAllSellerOrders,
  getCancelledSellerOrders,
  getCompletedSellerOrders,
  getSellerOrderById,
  updateOrderStatus,
  verifyPod,
  restoreOrderItemsStock,
};
