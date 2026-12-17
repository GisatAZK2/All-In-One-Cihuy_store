const { DateTime } = require('luxon');
const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  fromDbBoolean,
  insertAndReturn,
  insertManyAndReturn,
  parseJson,
  runTransaction,
  toDbBoolean,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');
const { applyDiscount } = require('../utils/applyDiscountAndVariants');

function normalizeOrder(row) {
  if (!row) return null;
  return {
    ...row,
    total_price: Number(row.total_price ?? 0),
    delivery_fee: Number(row.delivery_fee ?? 0),
    refund_requested: fromDbBoolean(row.refund_requested),
    buyer_address: parseJson(row.buyer_address, row.buyer_address || null),
    seller_address: parseJson(row.seller_address, row.seller_address || null),
    payment_data: parseJson(row.payment_data, row.payment_data || null),
  };
}

class OrderModel {
  static async findById(id, { sellerId = null, userId = null, includeRelations = false } = {}) {
    if (getProviderName() === 'supabase') {
      const sel = includeRelations
        ? '*, buyer:users(id, nama_penerima, no_telepon, email, username), seller:sellers(id, email, store_name, latitude, longitude, store_address, kelurahan, kecamatan, kabupaten, provinsi)'
        : '*';
      let q = supabase.from('orders').select(sel).eq('id', id);
      if (sellerId) q = q.eq('seller_id', sellerId);
      if (userId) q = q.eq('user_id', userId);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data || null;
    }

    const db = getKnex();
    let qb = db('orders').where({ id });
    if (sellerId) qb = qb.where({ seller_id: sellerId });
    if (userId) qb = qb.where({ user_id: userId });
    const order = await qb.first();
    if (!order) return null;
    const norm = normalizeOrder(order);
    if (!includeRelations) return norm;

    const [buyer, seller] = await Promise.all([
      norm.user_id
        ? db('users').select('id', 'nama_penerima', 'no_telepon', 'email', 'username').where({ id: norm.user_id }).first()
        : null,
      norm.seller_id
        ? db('sellers')
            .select('id', 'email', 'store_name', 'latitude', 'longitude', 'store_address', 'kelurahan', 'kecamatan', 'kabupaten', 'provinsi')
            .where({ id: norm.seller_id })
            .first()
        : null,
    ]);
    return { ...norm, buyer: buyer || null, seller: seller || null };
  }

  static async findByIdsAndSeller(orderIds = [], sellerId) {
    if (!orderIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('orders')
        .select('id, created_at, total_price, status, pickup_method, buyer_address, seller_address, shipping_cost, buyer:users(nama_penerima, no_telepon, email, username)')
        .in('id', orderIds)
        .eq('seller_id', sellerId);
      if (error) throw error;
      return data || [];
    }
    const db = getKnex();
    const orders = await db('orders').whereIn('id', orderIds).andWhere({ seller_id: sellerId });
    if (!orders.length) return [];
    const userIds = [...new Set<any>(orders.map((o) => o.user_id).filter(Boolean))];
    const users = userIds.length
      ? await db('users').select('id', 'nama_penerima', 'no_telepon', 'email', 'username').whereIn('id', userIds)
      : [];
    const userMap = new Map<any, any>(users.map((u) => [u.id, u]));
    return orders.map((o) => ({ ...normalizeOrder(o), buyer: userMap.get(o.user_id) || null }));
  }

  static async findByUser(userId, { status = null, excludeStatus = null, paymentMethod = null, paymentStatus = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('orders').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (status) q = q.eq('status', status);
      if (excludeStatus) q = q.not('status', 'in', `(${excludeStatus})`);
      if (paymentMethod) q = q.eq('payment_method', paymentMethod);
      if (paymentStatus) q = q.eq('payment_status', paymentStatus);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }

    let qb = getKnex()('orders').where({ user_id: userId }).orderBy('created_at', 'desc');
    if (status) qb = qb.where({ status });
    if (excludeStatus) qb = qb.whereNot('status', excludeStatus);
    if (paymentMethod) qb = qb.where({ payment_method: paymentMethod });
    if (paymentStatus) qb = qb.where({ payment_status: paymentStatus });
    const rows = await qb;
    return rows.map(normalizeOrder);
  }

  static async findBySeller(sellerId, { status = null, excludeStatuses = null, startIso = null, endIso = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('orders').select('*').eq('seller_id', sellerId).order('created_at', { ascending: false });
      if (status) q = q.eq('status', status);
      if (excludeStatuses?.length) q = q.not('status', 'in', `(${excludeStatuses.map((s) => `"${s}"`).join(',')})`);
      if (startIso) q = q.gte('created_at', startIso);
      if (endIso) q = q.lte('created_at', endIso);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }

    let qb = getKnex()('orders').where({ seller_id: sellerId }).orderBy('created_at', 'desc');
    if (status) qb = qb.where({ status });
    if (excludeStatuses?.length) qb = qb.whereNotIn('status', excludeStatuses);
    if (startIso) qb = qb.where('created_at', '>=', toDbTimestamp(startIso));
    if (endIso) qb = qb.where('created_at', '<=', toDbTimestamp(endIso));
    const rows = await qb;
    return rows.map(normalizeOrder);
  }

  static async findOrderItems(orderIds) {
    const ids = Array.isArray(orderIds) ? orderIds : [orderIds];
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('order_items').select('*').in('order_id', ids);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('order_items').whereIn('order_id', ids);
    return rows.map((r) => ({ ...r, discount_source: parseJson(r.discount_source, r.discount_source || null) }));
  }

  static async findOrderDetailsItems(orderIds) {
    const ids = Array.isArray(orderIds) ? orderIds : [orderIds];
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('order_details_items').select('*').in('order_id', ids);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('order_details_items').whereIn('order_id', ids);
  }

  static async createSnapshots(snapshotItems = []) {
    if (!snapshotItems.length) return;
    if (getProviderName() === 'supabase') {
      await supabase.from('order_item_details').insert(snapshotItems);
      await supabase.from('order_details_items').insert(snapshotItems);
      return;
    }
    const db = getKnex();
    const prepared = snapshotItems.map((item) => ({ ...item, created_at: toDbTimestamp(new Date()) }));
    await insertManyAndReturn(db, 'order_item_details', prepared);
    await insertManyAndReturn(db, 'order_details_items', prepared);
  }

  static async updateById(id, values, { includeRelations = false } = {}) {
    if (getProviderName() === 'supabase') {
      const sel = includeRelations
        ? '*, buyer:users(id, nama_penerima, no_telepon, email, username), seller:sellers(id, email, store_name)'
        : '*';
      const { data, error } = await supabase.from('orders').update(values).eq('id', id).select(sel).single();
      if (error) throw error;
      return data;
    }
    const dbValues = { ...values, updated_at: toDbTimestamp(values.updated_at || new Date()) };
    if (dbValues.buyer_address !== undefined) dbValues.buyer_address = toDbJson(dbValues.buyer_address);
    if (dbValues.seller_address !== undefined) dbValues.seller_address = toDbJson(dbValues.seller_address);
    if (dbValues.payment_data !== undefined) dbValues.payment_data = toDbJson(dbValues.payment_data);
    if (dbValues.refund_requested !== undefined) dbValues.refund_requested = toDbBoolean(dbValues.refund_requested);
    for (const tsCol of ['payment_expiry', 'confirm_deadline', 'pickup_deadline', 'delivery_deadline', 'confirm_by_buyers_deadline', 'rating_deadline', 'refunded_at']) {
      if (dbValues[tsCol] !== undefined) dbValues[tsCol] = toDbTimestamp(dbValues[tsCol]);
    }
    await updateAndReturn(getKnex(), 'orders', { id }, dbValues);
    return this.findById(id, { includeRelations });
  }

  static async updateStatusMany(orderIds = [], sellerId, status) {
    if (!orderIds.length) return;
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from('orders').update({ status }).in('id', orderIds).eq('seller_id', sellerId);
      if (error) throw error;
      return;
    }
    await getKnex()('orders')
      .whereIn('id', orderIds)
      .andWhere({ seller_id: sellerId })
      .update({ status, updated_at: toDbTimestamp(new Date()) });
  }

  static async deleteWithItems(orderIds) {
    const ids = Array.isArray(orderIds) ? orderIds : [orderIds];
    if (!ids.length) return;
    if (getProviderName() === 'supabase') {
      await supabase.from('order_items').delete().in('order_id', ids);
      await supabase.from('orders').delete().in('id', ids);
      return;
    }
    await runTransaction(async (tx) => {
      await tx('order_details_items').whereIn('order_id', ids).delete();
      await tx('order_item_details').whereIn('order_id', ids).delete();
      await tx('order_items').whereIn('order_id', ids).delete();
      await tx('orders').whereIn('id', ids).delete();
    });
  }

  static async incrementTerjual(orderId) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('increment_terjual', { order_id_input: orderId });
      if (error) throw error;
      return;
    }
    await runTransaction(async (tx) => {
      const items = await tx('order_items').select('product_id', 'quantity').where({ order_id: orderId });
      const totals = new Map<any, any>();
      for (const item of items) {
        totals.set(item.product_id, (totals.get(item.product_id) || 0) + Number(item.quantity || 0));
      }
      for (const [productId, qty] of totals.entries()) {
        if (qty > 0) await tx('products').where({ id: productId }).increment('terjual', qty);
      }
    });
  }

  static async findExpiredReceived(beforeIso) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, confirm_by_buyers_deadline')
        .eq('status', 'diterima')
        .lte('confirm_by_buyers_deadline', beforeIso);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('orders')
      .select('id', 'status', 'confirm_by_buyers_deadline')
      .where({ status: 'diterima' })
      .andWhere('confirm_by_buyers_deadline', '<=', toDbTimestamp(beforeIso));
  }

  static async findExpiredCompletedAndCanceled(beforeIso) {
    if (getProviderName() === 'supabase') {
      const [{ data: expired }, { data: canceled }] = await Promise.all([
        supabase.from('orders').select('id').lt('rating_deadline', beforeIso).eq('status', 'diterima oleh pembeli'),
        supabase.from('orders').select('id').eq('status', 'dibatalkan'),
      ]);
      return {
        expiredIds: (expired || []).map((o) => o.id),
        canceledIds: (canceled || []).map((o) => o.id),
      };
    }
    const db = getKnex();
    const [expired, canceled] = await Promise.all([
      db('orders').select('id').where({ status: 'diterima oleh pembeli' }).andWhere('rating_deadline', '<', toDbTimestamp(beforeIso)),
      db('orders').select('id').where({ status: 'dibatalkan' }),
    ]);
    return {
      expiredIds: expired.map((o) => o.id),
      canceledIds: canceled.map((o) => o.id),
    };
  }

  static async findPendingAutoCancelBatches(nowIso) {
    if (getProviderName() === 'supabase') {
      const sel = 'id, status, payment_method, payment_status, total_price, pickup_method, buyer:users(id, email, username), seller:sellers(id, email), order_items(id, quantity, price_per_item, product_id, variant_id, discount_source)';
      const [unconfirmed, pickup, delivery, payments] = await Promise.all([
        supabase.from('orders').select(sel).in('status', ['pending', 'processing']).lt('confirm_deadline', nowIso),
        supabase.from('orders').select(sel).eq('status', 'siap di ambil').lt('pickup_deadline', nowIso),
        supabase.from('orders').select(sel).eq('status', 'sedang di antar').lt('delivery_deadline', nowIso),
        supabase.from('orders').select(sel).eq('payment_status', 'pending').not('payment_expiry', 'is', null).lt('payment_expiry', nowIso),
      ]);
      return {
        expiredUnconfirmed: unconfirmed.data || [],
        expiredPickup: pickup.data || [],
        expiredDelivery: delivery.data || [],
        expiredPayments: payments.data || [],
      };
    }

    const db = getKnex();
    const ts = toDbTimestamp(nowIso);
    const hydrate = async (rows) => {
      if (!rows.length) return [];
      const orderIds = rows.map((r) => r.id);
      const userIds = [...new Set<any>(rows.map((r) => r.user_id).filter(Boolean))];
      const sellerIds = [...new Set<any>(rows.map((r) => r.seller_id).filter(Boolean))];
      const [items, users, sellers] = await Promise.all([
        db('order_items').whereIn('order_id', orderIds),
        userIds.length ? db('users').select('id', 'email', 'username').whereIn('id', userIds) : [],
        sellerIds.length ? db('sellers').select('id', 'email').whereIn('id', sellerIds) : [],
      ]);
      const uMap = new Map<any, any>(users.map((u) => [u.id, u]));
      const sMap = new Map<any, any>(sellers.map((s) => [s.id, s]));
      const iMap = new Map<any, any>();
      for (const it of items) {
        if (!iMap.has(it.order_id)) iMap.set(it.order_id, []);
        iMap.get(it.order_id).push({
          ...it,
          discount_source: parseJson(it.discount_source, it.discount_source || null),
        });
      }
      return rows.map((o) => ({
        ...normalizeOrder(o),
        buyer: uMap.get(o.user_id) || null,
        seller: sMap.get(o.seller_id) || null,
        order_items: iMap.get(o.id) || [],
      }));
    };

    const [r1, r2, r3, r4] = await Promise.all([
      db('orders').whereIn('status', ['pending', 'processing']).andWhere('confirm_deadline', '<', ts),
      db('orders').where({ status: 'siap di ambil' }).andWhere('pickup_deadline', '<', ts),
      db('orders').where({ status: 'sedang di antar' }).andWhere('delivery_deadline', '<', ts),
      db('orders').where({ payment_status: 'pending' }).whereNotNull('payment_expiry').andWhere('payment_expiry', '<', ts),
    ]);
    const [expiredUnconfirmed, expiredPickup, expiredDelivery, expiredPayments] = await Promise.all([
      hydrate(r1),
      hydrate(r2),
      hydrate(r3),
      hydrate(r4),
    ]);
    return { expiredUnconfirmed, expiredPickup, expiredDelivery, expiredPayments };
  }

  static async findSellerDailyStats(sellerId, startIsoDate, endIsoDate) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_daily_stats')
        .select('date, orders_count, new_customers_count, total_sales')
        .eq('seller_id', sellerId)
        .gte('date', startIsoDate)
        .lte('date', endIsoDate)
        .order('date', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('seller_daily_stats')
      .select('date', 'orders_count', 'new_customers_count', 'total_sales')
      .where({ seller_id: sellerId })
      .andWhere('date', '>=', startIsoDate)
      .andWhere('date', '<=', endIsoDate)
      .orderBy('date', 'asc');
  }

  static async checkoutAtomic({ itemsJson, userId, addressJson, paymentMethod, paymentId = null, paymentChannel = null, paymentExpiry = null }) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.rpc('checkout_atomic', {
        items_json: itemsJson,
        user_id: userId,
        address_json: addressJson,
        payment_method: paymentMethod,
        payment_id: paymentId,
        payment_channel: paymentChannel,
        payment_expiry: paymentExpiry,
      });
      if (error) throw error;
      return data;
    }

    return runTransaction(async (tx) => {
      const now = DateTime.utc();
      const productIds = [...new Set<any>(itemsJson.map((i) => i.product_id))];
      const variantIds = [...new Set<any>(itemsJson.map((i) => i.variant_id).filter(Boolean))];

      const [products, variants, eventProducts, flashSaleProducts, storeDiscountItems] = await Promise.all([
        tx('products').whereIn('id', productIds),
        variantIds.length ? tx('product_variants').whereIn('id', variantIds) : [],
        tx('event_products').whereIn('product_id', productIds),
        tx('flash_sale_products').whereIn('product_id', productIds),
        tx('store_discount_items')
          .join('store_discounts', 'store_discount_items.discount_id', 'store_discounts.id')
          .whereIn('store_discount_items.product_id', productIds)
          .select('store_discount_items.*', 'store_discounts.start_time', 'store_discounts.end_time'),
      ]);

      const eventIds = [...new Set<any>(eventProducts.map((e) => e.event_id))];
      const flashSaleIds = [...new Set<any>(flashSaleProducts.map((f) => f.flash_sale_id))];
      const [events, flashSales] = await Promise.all([
        eventIds.length ? tx('events').whereIn('id', eventIds) : [],
        flashSaleIds.length ? tx('flash_sales').whereIn('id', flashSaleIds) : [],
      ]);

      const prodMap = new Map<any, any>(products.map((p) => [p.id, p]));
      const varMap = new Map<any, any>(variants.map((v) => [v.id, v]));
      const eventMap = new Map<any, any>(events.map((e) => [e.id, e]));
      const fsMap = new Map<any, any>(flashSales.map((f) => [f.id, f]));

      const sellerIds = [...new Set<any>(products.map((p) => p.seller_id).filter(Boolean))];
      const sellers = sellerIds.length ? await tx('sellers').whereIn('id', sellerIds) : [];
      const sellerMap = new Map<any, any>(sellers.map((s) => [s.id, { ...s, is_delivery_available: fromDbBoolean(s.is_delivery_available) }]));

      const grouped = new Map<any, any>();
      const warnings = [];

      for (const reqItem of itemsJson) {
        const qty = Number(reqItem.qty || 1);
        const product = prodMap.get(reqItem.product_id);
        if (!product) throw new Error(`Produk ${reqItem.product_id} tidak ditemukan`);
        const variant = reqItem.variant_id ? varMap.get(reqItem.variant_id) : null;
        if (reqItem.variant_id && !variant) throw new Error(`Varian ${reqItem.variant_id} tidak ditemukan`);

        const basePrice = Number(variant ? variant.variant_price : product.product_price);
        let unitPrice = basePrice;
        let discountSource = { source: 'normal', id: null };

        // Check active promo priority: flash_sale > event > store_discount
        const activeFs = flashSaleProducts.find((fp) => {
          if (fp.product_id !== product.id) return false;
          if (variant && fp.variant_id !== variant.id) return false;
          if (!variant && fp.variant_id) return false;
          const fs = fsMap.get(fp.flash_sale_id);
          if (!fs || fs.status !== 'active') return false;
          const s = DateTime.fromJSDate(new Date(fs.start_time)).toUTC();
          const e = DateTime.fromJSDate(new Date(fs.end_time)).toUTC();
          return s <= now && e >= now && Number(fp.flash_stock || 0) >= qty;
        });

        const activeEp = !activeFs
          ? eventProducts.find((ep) => {
              if (ep.product_id !== product.id) return false;
              if (variant && ep.variant_id !== variant.id) return false;
              if (!variant && ep.variant_id) return false;
              const ev = eventMap.get(ep.event_id);
              if (!ev) return false;
              const s = DateTime.fromJSDate(new Date(ev.start_time)).toUTC();
              const e = DateTime.fromJSDate(new Date(ev.end_time)).toUTC();
              return s <= now && e >= now && Number(ep.event_stock || 0) >= qty;
            })
          : null;

        const activeSd =
          !activeFs && !activeEp
            ? storeDiscountItems.find((sdi) => {
                if (sdi.product_id !== product.id) return false;
                if (variant ? sdi.variant_id !== variant.id : sdi.variant_id !== null) return false;
                const s = DateTime.fromJSDate(new Date(sdi.start_time)).toUTC();
                const e = DateTime.fromJSDate(new Date(sdi.end_time)).toUTC();
                return s <= now && e >= now && Number(sdi.stock || 0) >= qty;
              })
            : null;

        if (activeFs) {
          const dec = await tx('flash_sale_products')
            .where({ id: activeFs.id })
            .andWhere('flash_stock', '>=', qty)
            .decrement('flash_stock', qty);
          if (dec) {
            unitPrice = applyDiscount(basePrice, activeFs.discount_percentage);
            discountSource = { source: 'flash_sale', id: activeFs.id };
          } else {
            warnings.push({ product_id: product.id, reason: 'promo_stock_exhausted' });
          }
        } else if (activeEp) {
          const dec = await tx('event_products')
            .where({ id: activeEp.id })
            .andWhere('event_stock', '>=', qty)
            .decrement('event_stock', qty);
          if (dec) {
            unitPrice = applyDiscount(basePrice, activeEp.event_discount);
            discountSource = { source: 'event', id: activeEp.id };
          } else {
            warnings.push({ product_id: product.id, reason: 'promo_stock_exhausted' });
          }
        } else if (activeSd) {
          const dec = await tx('store_discount_items')
            .where({ id: activeSd.id })
            .andWhere('stock', '>=', qty)
            .decrement('stock', qty);
          if (dec) {
            unitPrice = applyDiscount(basePrice, activeSd.discount_percentage);
            discountSource = { source: 'store_discount', id: activeSd.id };
          } else {
            warnings.push({ product_id: product.id, reason: 'promo_stock_exhausted' });
          }
        }

        if (discountSource.source === 'normal') {
          if (variant) {
            const dec = await tx('product_variants')
              .where({ id: variant.id })
              .andWhere('variant_stock', '>=', qty)
              .decrement('variant_stock', qty);
            if (!dec) throw new Error(`Stok varian ${variant.variant_name} tidak mencukupi`);
          } else {
            const dec = await tx('products')
              .where({ id: product.id })
              .andWhere('stock', '>=', qty)
              .decrement('stock', qty);
            if (!dec) throw new Error(`Stok produk ${product.product_name} tidak mencukupi`);
          }
        }

        const method = (reqItem.pickup_method || 'diambil').toLowerCase() === 'diantar' ? 'diantar' : 'diambil';
        const seller = sellerMap.get(product.seller_id);
        const actualMethod = method === 'diantar' && !seller?.is_delivery_available ? 'diambil' : method;
        const groupKey = `${product.seller_id}::${actualMethod}`;
        if (!grouped.has(groupKey)) {
          grouped.set(groupKey, {
            seller_id: product.seller_id,
            seller,
            pickup_method: actualMethod,
            items: [],
          });
        }
        grouped.get(groupKey).items.push({
          product_id: product.id,
          variant_id: variant?.id || null,
          quantity: qty,
          price_per_item: unitPrice,
          discount_source: discountSource,
        });
      }

      const createdOrders = [];
      const confirmDeadline = new Date(Date.now() + 3 * 60 * 60 * 1000);
      for (const group of grouped.values()) {
        const itemsSubtotal = group.items.reduce((sum, it) => sum + it.price_per_item * it.quantity, 0);
        const deliveryFee =
          group.pickup_method === 'diantar' && group.seller?.is_delivery_available
            ? Number(group.seller.delivery_fee || 0)
            : 0;
        const sellerAddress = group.seller
          ? {
              store_name: group.seller.store_name,
              store_address: group.seller.store_address,
              kelurahan: group.seller.kelurahan,
              kecamatan: group.seller.kecamatan,
              kabupaten: group.seller.kabupaten,
              provinsi: group.seller.provinsi,
              kode_pos: group.seller.kode_pos,
              latitude: group.seller.latitude,
              longitude: group.seller.longitude,
            }
          : null;

        const orderRow = await insertAndReturn(tx, 'orders', {
          user_id: userId,
          seller_id: group.seller_id,
          total_price: itemsSubtotal + deliveryFee,
          delivery_fee: deliveryFee,
          status: 'pending',
          pickup_method: group.pickup_method,
          payment_method: paymentMethod,
          payment_status: 'pending',
          payment_id: paymentId,
          payment_channel: paymentChannel,
          payment_expiry: paymentExpiry ? toDbTimestamp(paymentExpiry) : null,
          confirm_deadline: toDbTimestamp(confirmDeadline),
          buyer_address: toDbJson(addressJson),
          seller_address: toDbJson(sellerAddress),
          refund_requested: toDbBoolean(false),
          created_at: toDbTimestamp(new Date()),
          updated_at: toDbTimestamp(new Date()),
        });

        await insertManyAndReturn(
          tx,
          'order_items',
          group.items.map((it) => ({
            order_id: orderRow.id,
            product_id: it.product_id,
            variant_id: it.variant_id,
            quantity: it.quantity,
            price_per_item: it.price_per_item,
            discount_source: toDbJson(it.discount_source),
            created_at: toDbTimestamp(new Date()),
          }))
        );

        createdOrders.push(normalizeOrder(orderRow));
      }

      return { created_orders: createdOrders, warnings };
    });
  }
}

module.exports = OrderModel;
