const axios = require('axios');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const NodeCache = require('node-cache');
const QRCode = require('qrcode');
const CartModel = require('../models/CartModel');
const EscrowLedgerModel = require('../models/EscrowLedgerModel');
const FinanceModel = require('../models/FinanceModel');
const NotificationModel = require('../models/NotificationModel');
const OrderModel = require('../models/OrderModel');
const ProductModel = require('../models/ProductModel');
const RatingModel = require('../models/RatingModel');
const SellerModel = require('../models/SellerModel');
const SystemModel = require('../models/SystemModel');
const UserModel = require('../models/UserModel');
const {
  createCoreTransaction,
  getMidtransChannels,
  getMidtransConfig,
  getMidtransTransactionStatus,
  getPaymentChannelMetadata,
  normalizePaymentInstructions,
  toMidtransExpiryIso,
} = require('../services/paymentService');
const { attachVariantsStockDiscountWithRealDiscount } = require('../utils/applyDiscountAndVariants');
const { parseUserCookie } = require('../utils/sessionHelper');

const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
const orderCache = new NodeCache({ stdTTL: 30, checkperiod: 60 });

function safeParseImageUrl(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] || null;
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
    return typeof parsed === 'string' ? parsed : null;
  } catch {
    return data;
  }
}

function parseAddress(address, isBuyer = true) {
  if (!address) return { info: null, fullAddress: null };
  try {
    const addr = typeof address === 'string' ? JSON.parse(address) : address;
    if (isBuyer) {
      const { alamat_lengkap = '', kelurahan = '', kecamatan = '', kota_kabupaten = '', provinsi = '', kode_pos = '' } = addr;
      return {
        info: addr,
        fullAddress: [alamat_lengkap, kelurahan, kecamatan, kota_kabupaten, provinsi, kode_pos].filter(Boolean).join(', '),
      };
    }
    const { store_address = '', kelurahan = '', kecamatan = '', kota_kabupaten = '', provinsi = '' } = addr;
    return {
      info: addr,
      fullAddress: [store_address, kelurahan, kecamatan, kota_kabupaten, provinsi].filter(Boolean).join(', '),
    };
  } catch {
    return { info: null, fullAddress: null };
  }
}

async function attachRatings(orders, userId) {
  if (!orders.length) return orders;
  const orderIds = orders.map((order) => order?.id).filter(Boolean);
  if (!orderIds.length) return orders.map((order) => ({ ...order, is_rated: false }));
  const ratingsData = await RatingModel.findByUserAndOrderIds(userId, orderIds);
  const ratingsMap: Record<string, any> = {};
  for (const r of ratingsData) {
    if (!ratingsMap[r.order_item_id]) ratingsMap[r.order_item_id] = [];
    ratingsMap[r.order_item_id].push(r);
  }
  return orders.map((order) => {
    const updatedItems = (order.order_items || []).map((item) => ({
      ...item,
      ratings: ratingsMap[item.orderItemId] || [],
    }));
    const isRated = updatedItems.some((i) => i.ratings.length > 0);
    return { ...order, order_items: updatedItems, is_rated: isRated };
  });
}

async function attachPaymentInfo(order) {
  try {
    const channelInfo = getMidtransChannels().find((channel) => channel.channel_code === order.payment_channel);
    let expiryVerified = order.payment_data?.payment_expiry_source === 'midtrans';
    if (order.payment_method === 'digital' && order.payment_status === 'pending' && order.payment_id
      && !expiryVerified) {
      try {
        const transaction = await getMidtransTransactionStatus(order.payment_id);
        if (transaction.order_id === order.payment_id
          && Math.round(Number(transaction.gross_amount)) === Math.round(Number(order.total_price))) {
          const providerExpiry = toMidtransExpiryIso(transaction.expiry_time || transaction.expiry_date);
          const hadPaymentData = Boolean(order.payment_data);
          const providerInstructions = !hadPaymentData
            ? await normalizePaymentInstructions(transaction, order.payment_channel, getMidtransConfig())
            : order.payment_data;
          order.payment_data = {
            ...providerInstructions,
            payment_expiry: providerExpiry,
            payment_expiry_source: 'midtrans',
          };
          order.payment_expiry = providerExpiry;
          expiryVerified = true;
          const paymentUpdates: Record<string, any> = {};
          paymentUpdates.payment_data = order.payment_data;
          paymentUpdates.payment_expiry = providerExpiry;
          await OrderModel.updateById(order.id, paymentUpdates);
        }
      } catch {
        // Keep stored payment instructions available if Midtrans status is temporarily unavailable.
      }
    }
    const responsePaymentData = order.payment_data ? { ...order.payment_data } : null;
    if (responsePaymentData && !expiryVerified) responsePaymentData.payment_expiry = null;
    return {
      ...order,
      payment_expiry: expiryVerified ? order.payment_expiry : null,
      payment_data: responsePaymentData,
      payment_info: {
        method: order.payment_method,
        status: order.payment_status,
        channel_code: order.payment_channel,
        channel_name: channelInfo?.name,
        channel_category: channelInfo?.category,
        logo_url: channelInfo?.logo,
        expiry_date: expiryVerified ? order.payment_expiry : null,
        instructions: responsePaymentData,
      },
    };
  } catch {
    return order;
  }
}

async function hydrateOrdersList(ordersData) {
  if (!ordersData.length) return [];
  const orderIds = ordersData.map((o) => o.id);
  const [orderItems, detailItems] = await Promise.all([
    OrderModel.findOrderItems(orderIds),
    OrderModel.findOrderDetailsItems(orderIds),
  ]);

  const orderItemMap: Record<string, any> = {};
  const qtyByOrder: Record<string, any> = {};
  for (const oi of orderItems) {
    orderItemMap[`${oi.order_id}-${oi.product_id}-${oi.variant_id ?? 'null'}`] = { id: oi.id, quantity: oi.quantity ?? 0 };
    qtyByOrder[oi.order_id] = (qtyByOrder[oi.order_id] || 0) + (oi.quantity ?? 0);
  }

  const itemsByOrder: Record<string, any> = {};
  for (const item of detailItems) {
    const entry = orderItemMap[`${item.order_id}-${item.product_id}-${item.variant_id ?? 'null'}`] || { id: null, quantity: 0 };
    if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
    itemsByOrder[item.order_id].push({
      orderItemId: entry.id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_image_url: safeParseImageUrl(item.product_image_url),
      quantity: entry.quantity,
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
      ratings: [],
    });
  }

  return ordersData.map((order) => {
    const { payment_data: _paymentData, ...orderSummary } = order;
    const buyerInfo = parseAddress(order.buyer_address, true);
    const sellerInfo = parseAddress(order.seller_address, false);
    return {
      ...orderSummary,
      order_items: itemsByOrder[order.id] || [],
      total_quantity: qtyByOrder[order.id] || 0,
      buyer_info: buyerInfo.info,
      buyer_full_address: buyerInfo.fullAddress,
      seller_info: sellerInfo.info,
      seller_full_address: sellerInfo.fullAddress,
      is_rated: false,
    };
  });
}

async function listCanceledOrders(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk melihat daftar order batal.' });

    const cacheKey = `orders:canceled:${userInfo.id}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: '✅ Daftar order dibatalkan berhasil diambil.', orders: await attachRatings(cached, userInfo.id) });
    }

    const ordersData = await OrderModel.findByUser(userInfo.id, { status: 'dibatalkan' });
    if (!ordersData.length) return res.status(200).json({ message: '✅ Tidak ada order dibatalkan.', orders: [] });

    const orders = await hydrateOrdersList(ordersData);
    orderCache.set(cacheKey, orders);
    return res.status(200).json({ message: '✅ Daftar order dibatalkan berhasil diambil.', orders: await attachRatings(orders, userInfo.id) });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function listReceivedOrders(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk melihat daftar order diterima.' });

    const cacheKey = `orders:received:${userInfo.id}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: '✅ Daftar order diterima berhasil diambil.', orders: await attachRatings(cached, userInfo.id) });
    }

    const ordersData = await OrderModel.findByUser(userInfo.id, { status: 'diterima oleh pembeli' });
    if (!ordersData.length) return res.status(200).json({ message: '✅ Tidak ada order diterima.', orders: [] });

    const orders = await hydrateOrdersList(ordersData);
    orderCache.set(cacheKey, orders);
    return res.status(200).json({ message: '✅ Daftar order diterima berhasil diambil.', orders: await attachRatings(orders, userInfo.id) });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function checkout(req, res) {
  const startTime = Date.now();
  try {
    const { itemsToCheckout, pickupMethod, address, paymentMethod, selectedPaymentChannel, pin } = req.body;
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk checkout.' });
    if (!itemsToCheckout?.length) return res.status(400).json({ message: '⚠️ Tidak ada item untuk di-checkout.' });

    const lowerPay = paymentMethod?.toLowerCase();
    if (!lowerPay || !['cod', 'digital', 'balance'].includes(lowerPay)) {
      return res.status(400).json({ message: "⚠️ Metode pembayaran tidak valid. Pilih 'cod', 'digital', atau 'balance'." });
    }

    if (lowerPay === 'digital') {
      if (!selectedPaymentChannel) {
        return res.status(400).json({ message: '⚠️ Channel pembayaran diperlukan untuk metode pembayaran digital.' });
      }
      const channel = getMidtransChannels().find((entry) => entry.channel_code === selectedPaymentChannel);
      if (!channel || channel.custom_ui_supported === false) {
        return res.status(400).json({ message: '⚠️ Channel pembayaran tidak valid.' });
      }
    }

    const userData = await UserModel.findById(userInfo.id, [
      'alamat_lengkap', 'provinsi', 'kota_kabupaten', 'kecamatan', 'kelurahan',
      'kode_pos', 'nama_penerima', 'no_telepon', 'email', 'username',
    ]);
    if (!userData) {
      return res.status(401).json({
        message: 'Sesi buyer tidak ditemukan pada database aktif. Silakan login kembali.',
        needLogin: true,
      });
    }

    const adaDiantar = itemsToCheckout.some(
      (item) => (pickupMethod ? pickupMethod.toLowerCase() : (item.pickupMethod || 'diambil').toLowerCase()) === 'diantar'
    );

    let buyerAddress = userData;
    if (adaDiantar) {
      const isAlamatLengkap = [
        userData.alamat_lengkap, userData.provinsi, userData.kota_kabupaten,
        userData.kecamatan, userData.kelurahan, userData.kode_pos,
        userData.nama_penerima, userData.no_telepon,
      ].every(Boolean);

      if (!isAlamatLengkap && address) {
        const { nama_penerima, no_telepon, alamat_lengkap, kode_pos, provinsi_id, kota_id, kecamatan_id, kelurahan_id } = address;
        if (!nama_penerima || !no_telepon || !alamat_lengkap || !kode_pos || !provinsi_id || !kota_id || !kecamatan_id || !kelurahan_id) {
          return res.status(400).json({ message: '⚠️ Lengkapi semua field alamat pengiriman.', needUpdateAddress: true });
        }

        const [provName, kotaName, kecName, kelName] = await Promise.all([
          SystemModel.findRegionName('provinces', provinsi_id),
          SystemModel.findRegionName('regencies', kota_id),
          SystemModel.findRegionName('districts', kecamatan_id),
          SystemModel.findRegionName('villages', kelurahan_id),
        ]);
        if (!provName || !kotaName || !kecName || !kelName) {
          return res.status(500).json({ message: '❌ Gagal memvalidasi data wilayah.', error: 'Invalid region data' });
        }

        await UserModel.updateById(userInfo.id, {
          nama_penerima,
          no_telepon,
          alamat_lengkap,
          kode_pos,
          provinsi: provName,
          kota_kabupaten: kotaName,
          kecamatan: kecName,
          kelurahan: kelName,
        });

        buyerAddress = {
          nama_penerima, no_telepon, alamat_lengkap, kode_pos,
          provinsi: provName, kota_kabupaten: kotaName, kecamatan: kecName, kelurahan: kelName,
          email: userData.email, username: userData.username,
        };
      } else if (!isAlamatLengkap) {
        return res.status(400).json({ message: '⚠️ Lengkapi alamat pengiriman terlebih dahulu.', needUpdateAddress: true });
      }
    }

    const productIds = [...new Set<any>(itemsToCheckout.map((i) => i.productId))];
    const cacheKeyProducts = `products:${productIds.sort().join(',')}`;
    let products = cache.get(cacheKeyProducts);
    if (!products) {
      const [prodRows, varRows] = await Promise.all([
        ProductModel.findByIds(productIds),
        ProductModel.findVariantsByProductIds(productIds),
      ]);
      if (!prodRows.length) return res.status(500).json({ message: '❌ Gagal mengambil data produk.' });
      products = await attachVariantsStockDiscountWithRealDiscount(
        prodRows.map((p) => ({ ...p, variants: varRows.filter((v) => v.product_id === p.id) }))
      );
      cache.set(cacheKeyProducts, products);
    }

    const sellerIds = [...new Set<any>(products.map((p) => p.seller_id))];
    const cacheKeySellers = `sellers:${sellerIds.sort().join(',')}`;
    let sellerData = cache.get(cacheKeySellers);
    if (!sellerData) {
      sellerData = await SellerModel.findByIds(sellerIds, [
        'id', 'store_name', 'email', 'delivery_fee', 'is_delivery_available',
        'store_address', 'kelurahan', 'kecamatan', 'kabupaten', 'provinsi', 'kode_pos', 'latitude', 'longitude',
      ]);
      cache.set(cacheKeySellers, sellerData);
    }
    const sellerMap = Object.fromEntries(sellerData.map((s) => [s.id, s]));

    if (lowerPay === 'balance') {
      const balance = await FinanceModel.getUserBalance(userInfo.id);
      if (!balance.exists) return res.status(404).json({ message: '❌ User balance tidak ditemukan.' });
      if (!balance.user_pin_hash && !pin) {
        return res.status(400).json({
          message: '⚠️ PIN diperlukan untuk pembayaran menggunakan saldo. Silakan set PIN.',
          needSetPin: true,
        });
      }
      if (!balance.user_pin_hash && pin) {
        if (pin.toString().length < 4 || pin.toString().length > 6) {
          return res.status(400).json({ message: '⚠️ PIN harus 4-6 digit.' });
        }
        const newPinHash = await bcrypt.hash(pin.toString(), 12);
        await FinanceModel.updateUserBalance(userInfo.id, {
          user_pin_hash: newPinHash,
        });
        if (process.env.SEND_SERVICE_URL) {
          axios.post(`${process.env.SEND_SERVICE_URL}/send-email-user-pin-change`, { email: userData.email }).catch(() => {});
        }
      }
    }

    const snakeCaseItems = itemsToCheckout.map((i) => ({
      product_id: i.productId,
      variant_id: i.variantId,
      qty: i.qty,
      pickup_method: pickupMethod ? pickupMethod.toLowerCase() : (i.pickupMethod || 'diambil').toLowerCase(),
    }));

    const rpcResult = await OrderModel.checkoutAtomic({
      itemsJson: snakeCaseItems,
      userId: userInfo.id,
      addressJson: buyerAddress || address || null,
      paymentMethod: lowerPay,
      paymentChannel: selectedPaymentChannel || null,
    });

    const createdOrders = rpcResult.created_orders || [];
    const warnings = rpcResult.warnings || [];
    const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let pickupOnlyItemsCount = 0;
    let totalItemsCount = 0;
    for (const item of itemsToCheckout) {
      const product = productMap[item.productId];
      const seller = product ? sellerMap[product.seller_id] : null;
      if (!seller) continue;
      const method = pickupMethod ? pickupMethod.toLowerCase() : (item.pickupMethod || 'diambil').toLowerCase();
      const itemQty = item.qty || 1;
      totalItemsCount += itemQty;
      if (method === 'diantar' && !seller.is_delivery_available) pickupOnlyItemsCount += itemQty;
    }

    const { voucherCode, useLoyaltyCoins, affiliateCode, buyerLat, buyerLng } = req.body;
    const finalOrders = [];
    for (const order of createdOrders) {
      let paymentStatus = order.payment_status || 'pending';
      const pickupQrToken = crypto.randomBytes(12).toString('hex');

      // Calculate dynamic distance / extra km fee metadata if buyer coords available
      let extraDeliveryDiscount = 0;
      const seller = sellerMap[order.seller_id];
      let distanceKm = null;
      if (buyerLat != null && buyerLng != null && seller?.latitude != null && seller?.longitude != null) {
        const toRad = (deg) => (deg * Math.PI) / 180;
        const R = 6371;
        const dLat = toRad(Number(seller.latitude) - Number(buyerLat));
        const dLng = toRad(Number(seller.longitude) - Number(buyerLng));
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(toRad(Number(buyerLat))) *
            Math.cos(toRad(Number(seller.latitude))) *
            Math.sin(dLng / 2) ** 2;
        distanceKm = Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
      }

      // Optional Voucher & Loyalty application (safe no-op if unavailable)
      let voucherDiscount = 0;
      let coinsUsed = 0;
      let coinsDiscount = 0;
      try {
        const GrowthModel = require('../models/GrowthModel');
        if (voucherCode) {
          const check = await GrowthModel.validateVoucherForOrder({
            code: voucherCode,
            userId: userInfo.id,
            sellerId: order.seller_id,
            subtotal: Number(order.total_price || 0),
          });
          if (check.valid) {
            voucherDiscount = Number(check.discountAmount || 0);
            await GrowthModel.consumeVoucher({
              voucherId: check.voucher.id,
              userId: userInfo.id,
              orderId: order.id,
              discountAmount: voucherDiscount,
            });
          }
        }
        if (Number(useLoyaltyCoins) > 0) {
          const remainingAfterVoucher = Math.max(0, Number(order.total_price || 0) - voucherDiscount);
          const redeem = await GrowthModel.redeemLoyaltyCoins({
            userId: userInfo.id,
            orderId: order.id,
            coinsRequested: Math.min(Number(useLoyaltyCoins), remainingAfterVoucher),
          });
          coinsUsed = redeem.coinsRedeemed || 0;
          coinsDiscount = coinsUsed;
        }
        if (affiliateCode) {
          await GrowthModel.recordAffiliateOrderAttribution({
            affiliateCode,
            orderId: order.id,
            buyerId: userInfo.id,
            orderAmount: Math.max(0, Number(order.total_price || 0) - voucherDiscount - coinsDiscount),
          });
        }
      } catch {
        // Growth enhancements stay non-blocking
      }

      const effectiveTotal = Math.max(
        0,
        Number(order.total_price || 0) - voucherDiscount - coinsDiscount - extraDeliveryDiscount
      );
      if (effectiveTotal !== Number(order.total_price)) {
        order.total_price = effectiveTotal;
      }

      const baseOrderUpdates: Record<string, any> = {
        pickup_qr_token: pickupQrToken,
        ...(voucherCode && voucherDiscount > 0 ? { voucher_code: voucherCode, voucher_discount: voucherDiscount } : {}),
        ...(coinsUsed > 0 ? { loyalty_coins_used: coinsUsed, loyalty_discount: coinsDiscount } : {}),
        ...(affiliateCode ? { affiliate_code: affiliateCode } : {}),
        ...(distanceKm != null ? { distance_km: distanceKm } : {}),
        ...(effectiveTotal !== Number(order.total_price) ? { total_price: effectiveTotal } : {}),
      };
      await OrderModel.updateById(order.id, baseOrderUpdates);
      order.pickup_qr_token = pickupQrToken;

      if (lowerPay === 'digital') {
        const coreTransaction = await createCoreTransaction({
          orderId: `order-${order.id}`,
          amount: Number(order.total_price),
          channel: selectedPaymentChannel,
          items: [{
            id: `order-${order.id}`,
            price: Math.max(0, Math.round(Number(order.total_price || 0))),
            quantity: 1,
            name: `Pesanan UMKM ${order.id.slice(0, 8)}`,
          }],
          customer: {
            first_name: buyerAddress?.nama_penerima || userData.username || 'Pembeli',
            email: userData.email,
            phone: buyerAddress?.no_telepon,
          },
        });
        const paymentExpiry = coreTransaction.payment_expiry
          ? toMidtransExpiryIso(coreTransaction.payment_expiry)
          : null;
        const paymentData = {
          ...coreTransaction,
          payment_expiry: paymentExpiry,
          payment_expiry_source: paymentExpiry ? 'midtrans' : null,
        };
        await OrderModel.updateById(order.id, {
          payment_id: `order-${order.id}`,
          payment_url: coreTransaction.transaction_id,
          payment_data: paymentData,
          payment_channel: selectedPaymentChannel,
          payment_expiry: paymentExpiry,
          escrow_status: 'pending',
        });
        order.payment_id = `order-${order.id}`;
        order.payment_url = coreTransaction.transaction_id;
        order.payment_data = paymentData;
        order.payment_channel = selectedPaymentChannel;
        order.payment_expiry = paymentExpiry;
      } else if (lowerPay === 'balance') {
        const totalPrice = Number(order.total_price);
        if (totalPrice > 0) {
          try {
            await EscrowLedgerModel.atomicDeductUserBalance(userInfo.id, totalPrice, {
              orderId: order.id,
              metadata: { source: 'order_payment_balance' },
            });
          } catch (deductErr: any) {
            return res.status(400).json({
              message: deductErr.message || '⚠️ Saldo tidak cukup.',
            });
          }
          await OrderModel.updateById(order.id, {
            payment_status: 'paid',
            status: 'pending',
            payment_method: 'balance',
            payment_id: `BAL-${order.id}`,
            payment_channel: 'balance',
            payment_expiry: null,
            escrow_status: 'held',
            total_price: totalPrice,
          });
          paymentStatus = 'paid';
          order.payment_status = 'paid';
          order.status = 'pending';
          order.payment_id = `BAL-${order.id}`;
          order.payment_channel = 'balance';
          order.payment_expiry = null;
          order.escrow_status = 'held';
          await EscrowLedgerModel.createEscrowHoldForOrder({
            orderId: order.id,
            buyerId: userInfo.id,
            sellerId: order.seller_id,
            grossAmount: totalPrice,
            paymentChannel: 'balance',
          });
          await NotificationModel.create({
            recipientType: 'seller',
            recipientId: order.seller_id,
            title: 'Pesanan Baru Masuk (Escrow Ditahan)',
            message: `Pesanan #${order.id.slice(0, 8)} sebesar Rp ${totalPrice.toLocaleString('id-ID')} sudah dibayar & dana ditahan di escrow.`,
            category: 'order',
            linkUrl: `/seller/orders`,
            metadata: { order_id: order.id, gross_amount: totalPrice },
          }).catch(() => {});
        }
      } else if (lowerPay === 'cod') {
        await OrderModel.updateById(order.id, {
          payment_id: `COD-${order.id}`,
          payment_channel: 'cod',
          payment_expiry: null,
          payment_status: 'paid',
          escrow_status: 'cod',
        });
        paymentStatus = 'paid';
        order.payment_id = `COD-${order.id}`;
        order.payment_channel = 'cod';
        order.payment_expiry = null;
        order.payment_status = 'paid';
      }

      // Async snapshot & email notification
      (async () => {
        try {
          const orderItemsData = await OrderModel.findOrderItems(order.id);
          const snapshotItems = [];
          const emailProducts = [];
          for (const oi of orderItemsData) {
            const product = productMap[oi.product_id];
            if (!product) continue;
            const variant = oi.variant_id ? product.variants?.find((v) => v.id === oi.variant_id) : null;
            const basePrice = variant ? variant.variant_price : product.product_price;
            const discountPct = basePrice > 0 ? Math.round((1 - oi.price_per_item / basePrice) * 100) : 0;
            const parsedImg = safeParseImageUrl(product.product_image_url);
            const parsedVarImg = variant?.variant_image_url ? safeParseImageUrl(variant.variant_image_url) : null;

            snapshotItems.push({
              order_id: order.id,
              order_item_id: oi.id,
              product_id: oi.product_id,
              product_name: product.product_name,
              product_price: basePrice,
              final_price: oi.price_per_item,
              discount_percentage: discountPct,
              product_image_url: parsedImg,
              variant_id: variant?.id || null,
              variant_name: variant?.variant_name || null,
              variant_price: variant?.variant_price ?? null,
              variant_final_price: oi.price_per_item,
              variant_discount_percentage: discountPct,
              variant_image_url: parsedVarImg,
              quantity: oi.quantity,
            });
            emailProducts.push({
              product_name: product.product_name,
              variant_name: variant?.variant_name || null,
              quantity: oi.quantity,
              total_price: oi.price_per_item * oi.quantity,
              product_image_url: parsedVarImg || parsedImg,
            });
          }

          await OrderModel.createSnapshots(snapshotItems);
          const seller = sellerMap[order.seller_id];
          if (process.env.SEND_SERVICE_URL) {
            await axios.post(`${process.env.SEND_SERVICE_URL}/send-email-order`, {
              order_id: order.id,
              products: emailProducts,
              buyer_email: userInfo.email,
              seller_email: seller?.email,
              buyer_username: userInfo.username,
              seller_username: seller?.store_name || 'Toko Seller',
              pickup_method: order.pickup_method,
              new_status: 'pending',
              seller_address: order.seller_address,
              total_price: Number(order.total_price),
              delivery_fee: Number(seller?.delivery_fee || 0),
              buyer_address: buyerAddress,
              updated_at: order.updated_at || new Date().toISOString(),
              created_at: order.created_at || new Date().toISOString(),
              payment_channel: order.payment_channel || null,
              payment_expiry: order.payment_expiry || null,
              ...(lowerPay === 'balance' && paymentStatus === 'paid' && { balance_notification: true }),
            });
          }
        } catch (snapErr) {
          console.error('Snapshot/email background error:', snapErr.message);
        }
      })();

      finalOrders.push(order);
    }

    const cart = await CartModel.findByUserId(userInfo.id);
    if (cart?.items?.length) {
      const remainingItems = cart.items.filter(
        (cartItem) =>
          !itemsToCheckout.some(
            (checkoutItem) =>
              checkoutItem.productId === cartItem.productId &&
              (checkoutItem.variantId || null) === (cartItem.variantId || null)
          )
      );
      await CartModel.saveItems(userInfo.id, remainingItems, true);
    }

    const elapsed = (Date.now() - startTime) / 1000;
    let successMessage =
      pickupOnlyItemsCount > 0
        ? `✅ Berhasil checkout ${finalOrders.length} order. ⚠️ ${pickupOnlyItemsCount} item tidak bisa diantar, tapi bisa diambil sendiri ke toko. (⏱ ${elapsed}s)`
        : `✅ Berhasil checkout ${finalOrders.length} order. Semua item siap diproses! (⏱ ${elapsed}s)`;
    if (warnings.length) successMessage += ' ⚠️ Beberapa item menggunakan harga normal karena stok promo habis.';

    return res.status(200).json({
      message: successMessage,
      orders: finalOrders,
      warnings,
      delivery_stats: {
        total_items: totalItemsCount,
        pickup_only_items: pickupOnlyItemsCount,
        delivery_available_items: totalItemsCount - pickupOnlyItemsCount,
      },
    });
  } catch (err) {
    console.error('❌ Checkout error:', err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function calculateDeliveryFee(req, res) {
  try {
    const { itemsToCheckout, pickupMethod } = req.body;
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login dulu.' });
    if (!itemsToCheckout?.length) return res.status(400).json({ message: '⚠️ Tidak ada item untuk dihitung biaya kirim.' });

    const productIds = [...new Set<any>(itemsToCheckout.map((i) => i.productId))].sort();
    const cacheKeyProducts = `products:${productIds.join(',')}`;
    let products = cache.get(cacheKeyProducts);
    if (!products) {
      const rawProducts = await ProductModel.findByIds(productIds, ['id', 'seller_id', 'product_price', 'product_name', 'product_image_url', 'stock']);
      if (!rawProducts.length) return res.status(500).json({ message: '❌ Gagal mengambil data produk.' });
      products = await attachVariantsStockDiscountWithRealDiscount(rawProducts);
      cache.set(cacheKeyProducts, products);
    }
    const productMap = new Map<any, any>(products.map((p) => [p.id, p]));

    const sellerIds = [...new Set<any>(products.map((p) => p.seller_id))].sort();
    const cacheKeySellers = `sellers:fee:${sellerIds.join(',')}`;
    let sellers = cache.get(cacheKeySellers);
    if (!sellers) {
      sellers = await SellerModel.findByIds(sellerIds, ['id', 'store_name', 'delivery_fee', 'is_delivery_available']);
      cache.set(cacheKeySellers, sellers);
    }
    const sellerMap = new Map<any, any>(sellers.map((s) => [s.id, s]));

    const groupedOrders = itemsToCheckout.reduce((acc, item) => {
      const product = productMap.get(item.productId);
      if (!product) return acc;
      let method = pickupMethod ? pickupMethod.toLowerCase() : (item.pickupMethod || 'diambil').toLowerCase();
      if (method === 'pengambilan') method = 'diambil';
      const key = `${product.seller_id}-${method}`;
      if (!acc[key]) acc[key] = { seller_id: product.seller_id, pickup_method: method, items: [] };
      acc[key].items.push(item);
      return acc;
    }, {});

    const resultPerGroup = (Object.values(groupedOrders) as any[])
      .map((group) => {
        const seller = sellerMap.get(group.seller_id);
        if (!seller) return null;

        const totalProduk = group.items.reduce((sum, item) => {
          const productData = productMap.get(item.productId);
          let price = productData?.product_price ?? 0;
          if (item.variantId && productData?.variants?.length) {
            const variant = productData.variants.find((v) => v.id === item.variantId);
            price = variant?.final_price ?? variant?.variant_price ?? price;
          } else {
            price = productData?.finalPrice ?? productData?.product_price ?? 0;
          }
          return sum + price * (item.qty || 1);
        }, 0);

        let delivery_fee = 0;
        let delivery_note = 'tidak bisa diantar';
        let delivery_status = 'pickup_only';
        if (group.pickup_method === 'diantar') {
          if (seller.is_delivery_available) {
            delivery_fee = seller.delivery_fee || 0;
            delivery_note = 'bisa diantar';
            delivery_status = 'delivery_available';
          } else {
            delivery_note = 'tidak bisa diantar - hanya pickup';
          }
        } else if (group.pickup_method === 'diambil') {
          delivery_note = seller.is_delivery_available ? 'bisa diantar (tapi pickup dipilih)' : 'hanya bisa pickup';
          delivery_status = seller.is_delivery_available ? 'delivery_available' : 'pickup_only';
        }

        const itemCount = group.items.reduce((sum, item) => sum + (item.qty || 1), 0);
        return {
          seller_id: seller.id,
          store_name: seller.store_name,
          pickup_method: group.pickup_method,
          total_produk: totalProduk,
          delivery_fee,
          delivery_note,
          delivery_status,
          item_count: itemCount,
          total_semua: totalProduk + delivery_fee,
        };
      })
      .filter(Boolean);

    const grandTotalProduk = resultPerGroup.reduce((sum, s) => sum + s.total_produk, 0);
    const grandTotalOngkir = resultPerGroup.reduce((sum, s) => sum + s.delivery_fee, 0);
    const grandTotalSemua = grandTotalProduk + grandTotalOngkir;
    const totalItems = itemsToCheckout.reduce((sum, item) => sum + (item.qty || 1), 0);
    const pickupOnlyItems = resultPerGroup.filter((g) => g.delivery_status === 'pickup_only').reduce((sum, g) => sum + g.item_count, 0);

    const wallet = await FinanceModel.getUserBalance(userInfo.id);
    const channels = getMidtransChannels();
    const { CHANNEL_LOGOS, CHANNEL_LIMITS } = getPaymentChannelMetadata();
    const sellerOrderTotals = resultPerGroup.map((seller) => Number(seller.total_semua || 0));
    const mappedChannels = channels.map((c) => {
      const limits = CHANNEL_LIMITS[c.channel_code] || {};
      const isAvailable = sellerOrderTotals.every((amount) =>
        amount >= (limits.min_amount || 0) && (limits.max_amount ? amount <= limits.max_amount : true)
      );
      return {
        channel_code: c.channel_code,
        name: c.name,
        type: c.category,
        is_enabled: null,
        logo: CHANNEL_LOGOS[c.channel_code] || null,
        min_amount: limits.min_amount || 0,
        max_amount: limits.max_amount || null,
        available: isAvailable && c.custom_ui_supported !== false,
        note: c.custom_ui_supported === false ? 'Belum tersedia pada antarmuka pembayaran Cihuy' : isAvailable ? 'bisa bayar' : 'tidak bisa bayar',
      };
    });

    return res.status(200).json({
      message: '✅ Data checkout berhasil dihitung.',
      sellers: resultPerGroup,
      total_produk_semua: grandTotalProduk,
      total_ongkir_semua: grandTotalOngkir,
      total_checkout_semua: grandTotalSemua,
      delivery_stats: {
        total_items: totalItems,
        pickup_only_items: pickupOnlyItems,
        delivery_available_items: totalItems - pickupOnlyItems,
        message:
          pickupOnlyItems > 0
            ? `⚠️ ${pickupOnlyItems} item tidak bisa diantar, tapi bisa diambil sendiri ke toko`
            : '✅ Semua item bisa diantar',
      },
      payment_methods: {
        cod: { method: 'cod', name: 'Cash on Delivery', available: true },
        balance: {
          method: 'balance',
          name: 'Saldo Akun',
          available: true,
          balance: wallet.balance,
          withdrawable_balance: wallet.withdrawable_balance,
        },
        midtrans: { env: getMidtransConfig().isProduction ? 'production' : 'sandbox', channels: mappedChannels },
      },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server.', error: err.message });
  }
}

async function confirmReceive(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });
    const order = await OrderModel.findById(req.params.id);
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    if (String(order.user_id) !== String(userInfo.id)) return res.status(403).json({ message: '⚠️ Tidak punya akses ke order ini.' });
    if (order.status !== 'diterima') {
      return res.status(400).json({ message: '⚠️ Hanya order yang sudah diantar oleh penjual / sudah diambil' });
    }

    const ratingDeadline = new Date();
    ratingDeadline.setDate(ratingDeadline.getDate() + 1);

    let escrowReleaseResult: any = null;
    try {
      escrowReleaseResult = await EscrowLedgerModel.releaseEscrowToSeller(order.id);
    } catch (escrowErr: any) {
      return res.status(409).json({
        message: escrowErr.message || 'Dana escrow sedang dibekukan karena dispute aktif.',
      });
    }

    const updated = await OrderModel.updateById(order.id, {
      status: 'diterima oleh pembeli',
      rating_deadline: ratingDeadline.toISOString(),
      confirm_by_buyers_deadline: null,
      escrow_status: escrowReleaseResult && !escrowReleaseResult.skipped ? 'released' : order.escrow_status || 'released',
    });

    // Award buyer loyalty coins (1% of paid order total, min 10 coins) & finalize affiliate commissions
    try {
      const GrowthModel = require('../models/GrowthModel');
      const coinsEarned = Math.max(10, Math.floor(Number(order.total_price || 0) * 0.01));
      await GrowthModel.awardLoyaltyCoins({
        userId: userInfo.id,
        orderId: order.id,
        coins: coinsEarned,
        description: `Reward pesanan #${order.id.slice(0, 8)} selesai`,
      });
      await GrowthModel.releaseAffiliateCommissionForOrder(order.id);
    } catch {
      // Non-blocking loyalty/affiliate reward
    }

    if (order.seller_id) {
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: order.seller_id,
        title: 'Dana Escrow Dirilis ke Saldo Toko',
        message: `Pembeli mengonfirmasi pesanan #${order.id.slice(0, 8)}. Dana net Rp ${Number(
          escrowReleaseResult?.escrow?.net_seller_amount ?? order.total_price ?? 0
        ).toLocaleString('id-ID')} sudah masuk ke saldo dapat ditarik.`,
        category: 'finance',
        linkUrl: '/seller/finance',
        metadata: { order_id: order.id },
      }).catch(() => {});
    }

    return res.status(200).json({
      message: '✅ Order berhasil dikonfirmasi diterima dan dana escrow dirilis.',
      order: updated,
      escrow: escrowReleaseResult,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getPickupQr(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });
    const order = await OrderModel.findById(req.params.id);
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    if (String(order.user_id) !== String(userInfo.id)) {
      return res.status(403).json({ message: '⚠️ Tidak punya akses ke order ini.' });
    }
    let token = order.pickup_qr_token;
    if (!token) {
      token = crypto.randomBytes(12).toString('hex');
      await OrderModel.updateById(order.id, { pickup_qr_token: token });
    }
    const payload = JSON.stringify({ order_id: order.id, qr_token: token });
    const qr_data_url = await QRCode.toDataURL(payload, { width: 280, margin: 2 });
    return res.json({
      order_id: order.id,
      pickup_qr_token: token,
      qr_data_url,
      pod_verified_at: order.pod_verified_at || null,
    });
  } catch (err: any) {
    return res.status(500).json({ message: '❌ Gagal membuat QR Serah Terima', error: err.message });
  }
}

async function deleteOrder(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });
    const order = await OrderModel.findById(req.params.id);
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    if (String(order.user_id) !== String(userInfo.id)) return res.status(403).json({ message: '⚠️ Tidak punya akses ke order ini.' });
    if (order.status !== 'diterima oleh pembeli') {
      return res.status(400).json({ message: '⚠️ Order hanya bisa dihapus jika sudah diterima oleh pembeli.' });
    }
    await OrderModel.deleteWithItems(order.id);
    return res.status(200).json({ message: '✅ Order dan order_items berhasil dihapus. Rating tetap aman.' });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function listPendingPayments(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk melihat daftar pembayaran pending.' });

    const cacheKey = `order:payment:allpending:${userInfo.id}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: '✅ Daftar pembayaran pending berhasil diambil (cache).', data: await attachRatings(cached, userInfo.id) });
    }

    const orders = await OrderModel.findByUser(userInfo.id, { paymentMethod: 'digital', paymentStatus: 'pending' });
    if (!orders.length) return res.status(200).json({ message: '✅ Tidak ada order digital pending.', data: [] });

    const hydrated = await hydrateOrdersList(orders);
    // Keep the same `id` / `order_items` shape as the other order-list endpoint.
    // Payment instructions are loaded on demand when a buyer opens order details.
    const pendingOrders = hydrated.map((order) => ({
      ...order,
      payment_info: {
        method: order.payment_method,
        status: order.payment_status,
        channel_code: order.payment_channel,
        expiry_date: order.payment_expiry,
      },
      is_rated: false,
    }));

    orderCache.set(cacheKey, pendingOrders);
    return res.status(200).json({ message: '✅ Daftar pembayaran pending berhasil diambil.', data: await attachRatings(pendingOrders, userInfo.id) });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function listAllOrders(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk melihat daftar order.' });

    const cacheKey = `orders:list:${userInfo.id}`;
    const cached = orderCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({ message: '✅ Daftar order berhasil diambil.', orders: await attachRatings(cached, userInfo.id) });
    }

    const ordersData = await OrderModel.findByUser(userInfo.id, { excludeStatus: 'dibatalkan' });
    if (!ordersData.length) return res.status(200).json({ message: '✅ Tidak ada order.', orders: [] });

    const orders = await hydrateOrdersList(ordersData);
    orderCache.set(cacheKey, orders);
    return res.status(200).json({ message: '✅ Daftar order berhasil diambil.', orders: await attachRatings(orders, userInfo.id) });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getOrderById(req, res) {
  try {
    const { orderId } = req.params;
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login untuk melihat detail order.' });

    const cacheKey = `order:detail:${userInfo.id}:${orderId}`;
    let cached = orderCache.get(cacheKey);
    if (cached) {
      let [rated] = await attachRatings([cached], userInfo.id);
      if (rated.payment_method === 'digital' && rated.payment_status === 'pending') {
        rated = await attachPaymentInfo(rated);
      }
      return res.status(200).json({ message: '✅ Detail order berhasil diambil (cache).', order: rated });
    }

    const order = await OrderModel.findById(orderId, { userId: userInfo.id });
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });

    const [hydrated] = await hydrateOrdersList([order]);
    let orderResult = hydrated;
    orderResult.payment_data = order.payment_data || null;
    if (orderResult.payment_method === 'digital' && orderResult.payment_status === 'pending') {
      orderResult = await attachPaymentInfo(orderResult);
    }

    orderCache.set(cacheKey, orderResult);
    const [finalOrder] = await attachRatings([orderResult], userInfo.id);
    return res.status(200).json({ message: '✅ Detail order berhasil diambil.', order: finalOrder });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function refreshPaymentStatus(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: 'Silakan masuk untuk memeriksa pembayaran.' });

    const order = await OrderModel.findById(req.params.id, { userId: userInfo.id });
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    if (order.payment_method !== 'digital' || !order.payment_id) {
      return res.status(400).json({ message: 'Pesanan ini tidak memiliki transaksi pembayaran digital.' });
    }
    const transaction = await getMidtransTransactionStatus(order.payment_id);
    if (transaction.order_id !== order.payment_id
      || Math.round(Number(transaction.gross_amount)) !== Math.round(Number(order.total_price))) {
      return res.status(409).json({ message: 'Data transaksi tidak cocok dengan pesanan.' });
    }

    const providerExpiry = toMidtransExpiryIso(transaction.expiry_time || transaction.expiry_date);
    order.payment_expiry = providerExpiry;
    order.payment_data = {
      ...(order.payment_data || {}),
      payment_expiry: providerExpiry,
      payment_expiry_source: 'midtrans',
    };
    await OrderModel.updateById(order.id, {
      payment_expiry: providerExpiry,
      payment_data: order.payment_data,
    });

    const paymentStatus = require('../services/paymentService').mapMidtransToDBStatus(transaction);
    if (paymentStatus === 'success' && order.payment_status !== 'paid') {
      await OrderModel.updateById(order.id, {
        payment_status: 'paid',
        escrow_status: 'held',
        payment_channel: order.payment_channel || transaction.payment_type || 'midtrans',
        confirm_deadline: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      });
      const sellerId = order.seller_id;
      if (sellerId && Number(order.total_price) > 0) {
        await EscrowLedgerModel.createEscrowHoldForOrder({
          orderId: order.id,
          buyerId: order.user_id,
          sellerId,
          grossAmount: Number(order.total_price),
          paymentChannel: order.payment_channel || transaction.payment_type || 'midtrans',
        });
        await NotificationModel.create({
          recipientType: 'seller',
          recipientId: sellerId,
          title: 'Pembayaran Diterima (Dana Ditahan Escrow)',
          message: `Pembayaran Midtrans order #${order.id.slice(0, 8)} sebesar Rp ${Number(order.total_price).toLocaleString('id-ID')} sudah dikonfirmasi.`,
          category: 'order',
          linkUrl: '/seller/orders',
          metadata: { order_id: order.id, gross_amount: Number(order.total_price) },
        }).catch(() => {});
      }
    } else if (['expired', 'failed', 'cancelled'].includes(paymentStatus) && order.payment_status !== 'paid') {
      await OrderModel.updateById(order.id, {
        payment_status: paymentStatus,
        ...(paymentStatus === 'expired' ? { status: 'dibatalkan', refund_requested: false } : {}),
      });
    }
    orderCache.del(`order:detail:${userInfo.id}:${order.id}`);
    return res.status(200).json({ payment_status: paymentStatus, expiry_date: providerExpiry || order.payment_expiry || null });
  } catch (error) {
    console.error('Payment status refresh failed:', error.message);
    return res.status(502).json({ message: 'Status pembayaran belum dapat diperiksa. Coba lagi sebentar.' });
  }
}

module.exports = {
  calculateDeliveryFee,
  checkout,
  confirmReceive,
  deleteOrder,
  getOrderById,
  getPickupQr,
  refreshPaymentStatus,
  listAllOrders,
  listCanceledOrders,
  listPendingPayments,
  listReceivedOrders,
};
