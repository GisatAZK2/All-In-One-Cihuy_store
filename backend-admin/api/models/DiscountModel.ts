const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  fromDbArray,
  fromDbBoolean,
  insertAndReturn,
  insertManyAndReturn,
  parseJson,
  toDbArray,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');

function normalizeEvent(row) {
  if (!row) return null;
  return {
    ...row,
    categories: fromDbArray(row.categories, []),
    rules: parseJson(row.rules, row.rules || null),
  };
}

class DiscountModel {
  // ===== EVENTS =====
  static async createEvent(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = {
      ...values,
      start_time: toDbTimestamp(values.start_time),
      end_time: toDbTimestamp(values.end_time),
      categories: values.categories ? toDbArray(values.categories) : null,
      created_at: toDbTimestamp(new Date()),
      updated_at: toDbTimestamp(new Date()),
    };
    const row = await insertAndReturn(getKnex(), 'events', dbValues);
    return normalizeEvent(row);
  }

  static async findAllEvents({ orderBy = 'start_time', ascending = true } = {}) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').select('*').order(orderBy, { ascending });
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('events').orderBy(orderBy, ascending ? 'asc' : 'desc');
    return rows.map(normalizeEvent);
  }

  static async updateEventById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').update(values).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = { ...values, updated_at: toDbTimestamp(values.updated_at || new Date()) };
    if (dbValues.start_time !== undefined) dbValues.start_time = toDbTimestamp(dbValues.start_time);
    if (dbValues.end_time !== undefined) dbValues.end_time = toDbTimestamp(dbValues.end_time);
    if (dbValues.categories !== undefined) dbValues.categories = dbValues.categories ? toDbArray(dbValues.categories) : null;
    const row = await updateAndReturn(getKnex(), 'events', { id }, dbValues);
    return normalizeEvent(row);
  }

  static async deleteEventById(id) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    await getKnex()('events').where({ id }).delete();
  }

  static async findEventById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()('events').where({ id }).first();
    return normalizeEvent(row);
  }

  static async findEventsByIds(ids = []) {
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').select('id, title, start_time, end_time').in('id', ids);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('events').select('id', 'title', 'start_time', 'end_time').whereIn('id', ids);
    return rows.map(normalizeEvent);
  }

  static async findFinishedEvents(beforeIso) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('events').select('id').lt('end_time', beforeIso);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('events').select('id').where('end_time', '<', toDbTimestamp(beforeIso));
  }

  static async findEventProductsByEventId(eventId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('event_products').select('*').eq('event_id', eventId);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('event_products').where({ event_id: eventId });
  }

  static async findEventProductsByProductIds(productIds = []) {
    if (!productIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('event_products')
        .select('event_discount, event_id, variant_id, product_id, event_stock')
        .in('product_id', productIds);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('event_products')
      .select('event_discount', 'event_id', 'variant_id', 'product_id', 'event_stock')
      .whereIn('product_id', productIds);
  }

  static async findEventProductEntry({ eventId, productId, variantId = null, id = null }) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('event_products').select('*');
      if (id) q = q.eq('id', id);
      if (eventId) q = q.eq('event_id', eventId);
      if (productId) q = q.eq('product_id', productId);
      q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data || null;
    }
    let qb = getKnex()('event_products');
    if (id) qb = qb.where({ id });
    if (eventId) qb = qb.where({ event_id: eventId });
    if (productId) qb = qb.where({ product_id: productId });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    return (await qb.first()) || null;
  }

  static async createEventProducts(rows = []) {
    if (!rows.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('event_products').insert(rows).select();
      if (error) throw error;
      return data || [];
    }
    const prepared = rows.map((r) => ({ ...r, created_at: toDbTimestamp(new Date()) }));
    return insertManyAndReturn(getKnex(), 'event_products', prepared);
  }

  static async updateEventProduct({ eventId, productId, variantId = null, values }) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('event_products').update(values).eq('event_id', eventId).eq('product_id', productId);
      if (variantId) q = q.eq('variant_id', variantId);
      else q = q.is('variant_id', null);
      const { error } = await q;
      if (error) throw error;
      return;
    }
    let qb = getKnex()('event_products').where({ event_id: eventId, product_id: productId });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    await qb.update(values);
  }

  static async incrementEventStock({ id = null, productId, variantId = null, qty }) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      let q = supabase.from('event_products').select('id, event_stock').eq('product_id', productId);
      if (id) q = q.eq('id', id);
      q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      const { data } = await q.maybeSingle();
      if (data) {
        await supabase.from('event_products').update({ event_stock: (data.event_stock || 0) + amount }).eq('id', data.id);
      }
      return;
    }
    let qb = getKnex()('event_products').where({ product_id: productId });
    if (id) qb = qb.where({ id });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    await qb.increment('event_stock', amount);
  }

  static async deleteEventProducts({ eventId, productId = null, productIds = null, variantId = null }) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('event_products').delete().eq('event_id', eventId);
      if (productId) q = q.eq('product_id', productId);
      if (productIds) q = q.in('product_id', productIds);
      if (variantId) q = q.eq('variant_id', variantId);
      const { error } = await q;
      if (error) throw error;
      return;
    }
    let qb = getKnex()('event_products').where({ event_id: eventId });
    if (productId) qb = qb.where({ product_id: productId });
    if (productIds) qb = qb.whereIn('product_id', productIds);
    if (variantId) qb = qb.where({ variant_id: variantId });
    await qb.delete();
  }

  // ===== FLASH SALES =====
  static async createFlashSale(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('flash_sales').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    return insertAndReturn(getKnex(), 'flash_sales', {
      ...values,
      start_time: toDbTimestamp(values.start_time),
      end_time: toDbTimestamp(values.end_time),
      created_at: toDbTimestamp(new Date()),
    });
  }

  static async findFlashSaleById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('flash_sales').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    return (await getKnex()('flash_sales').where({ id }).first()) || null;
  }

  static async findFlashSalesByIds(ids = []) {
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('flash_sales').select('*').in('id', ids);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('flash_sales').whereIn('id', ids);
  }

  static async findFlashSalesInRange(startIso, endIso = null) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('flash_sales').select('*').gte('start_time', startIso).order('start_time', { ascending: true });
      if (endIso) q = q.lt('start_time', endIso);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('flash_sales').where('start_time', '>=', toDbTimestamp(startIso)).orderBy('start_time', 'asc');
    if (endIso) qb = qb.andWhere('start_time', '<', toDbTimestamp(endIso));
    return qb;
  }

  static async findExpiredFlashSales(beforeIso, status = null) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('flash_sales').select('*').lt('end_time', beforeIso);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('flash_sales').where('end_time', '<', toDbTimestamp(beforeIso));
    if (status) qb = qb.andWhere({ status });
    return qb;
  }

  static async disableFlashSales(ids = []) {
    if (!ids.length) return;
    if (getProviderName() === 'supabase') {
      await supabase.from('flash_sales').update({ status: 'disabled' }).in('id', ids);
      return;
    }
    await getKnex()('flash_sales').whereIn('id', ids).update({ status: 'disabled' });
  }

  static async deleteFlashSaleById(id) {
    if (getProviderName() === 'supabase') {
      await supabase.from('flash_sales').delete().eq('id', id);
      return;
    }
    await getKnex()('flash_sales').where({ id }).delete();
  }

  static async findFlashSaleProductsByProductIds(productIds = []) {
    if (!productIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('flash_sale_products')
        .select('flash_sale_id, discount_percentage, variant_id, product_id, flash_stock')
        .in('product_id', productIds);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('flash_sale_products')
      .select('flash_sale_id', 'discount_percentage', 'variant_id', 'product_id', 'flash_stock')
      .whereIn('product_id', productIds);
  }

  static async findFlashSaleProductsDetailed(flashSaleIds = []) {
    if (!flashSaleIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('flash_sale_products')
        .select(`
          *,
          products(id, product_name, product_image_url, product_price, stock, terjual, ratings!left(rating)),
          sellers(id, name, is_delivery_available, delivery_fee),
          product_variants(id, variant_name, variant_price, variant_stock, variant_image_url)
        `)
        .in('flash_sale_id', flashSaleIds);
      if (error) throw error;
      return data || [];
    }

    const db = getKnex();
    const fspRows = await db('flash_sale_products').whereIn('flash_sale_id', flashSaleIds);
    if (!fspRows.length) return [];

    const productIds = [...new Set<any>(fspRows.map((r) => r.product_id).filter(Boolean))];
    const sellerIds = [...new Set<any>(fspRows.map((r) => r.seller_id).filter(Boolean))];
    const variantIds = [...new Set<any>(fspRows.map((r) => r.variant_id).filter(Boolean))];

    const [products, ratings, sellers, variants] = await Promise.all([
      productIds.length ? db('products').whereIn('id', productIds) : [],
      productIds.length ? db('ratings').select('product_id', 'rating').whereIn('product_id', productIds) : [],
      sellerIds.length
        ? db('sellers').select('id', 'name', 'is_delivery_available', 'delivery_fee').whereIn('id', sellerIds)
        : [],
      variantIds.length ? db('product_variants').whereIn('id', variantIds) : [],
    ]);

    const ratingMap = new Map<any, any>();
    for (const r of ratings) {
      if (!ratingMap.has(r.product_id)) ratingMap.set(r.product_id, []);
      ratingMap.get(r.product_id).push({ rating: Number(r.rating) });
    }
    const prodMap = new Map<any, any>(products.map((p) => [p.id, { ...p, ratings: ratingMap.get(p.id) || [] }]));
    const sellerMap = new Map<any, any>(
      sellers.map((s) => [s.id, { ...s, is_delivery_available: fromDbBoolean(s.is_delivery_available) }])
    );
    const varMap = new Map<any, any>(variants.map((v) => [v.id, v]));

    return fspRows.map((fsp) => ({
      ...fsp,
      products: prodMap.get(fsp.product_id) || null,
      sellers: sellerMap.get(fsp.seller_id) || null,
      product_variants: fsp.variant_id ? varMap.get(fsp.variant_id) || null : null,
    }));
  }

  static async findFlashSaleProductsByFilter({ flashSaleId = null, flashSaleIds = null, sellerId = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('flash_sale_products').select('*');
      if (flashSaleId) q = q.eq('flash_sale_id', flashSaleId);
      if (flashSaleIds) q = q.in('flash_sale_id', flashSaleIds);
      if (sellerId) q = q.eq('seller_id', sellerId);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('flash_sale_products').select('*');
    if (flashSaleId) qb = qb.where({ flash_sale_id: flashSaleId });
    if (flashSaleIds) {
      if (!flashSaleIds.length) return [];
      qb = qb.whereIn('flash_sale_id', flashSaleIds);
    }
    if (sellerId) qb = qb.where({ seller_id: sellerId });
    return qb;
  }

  static async createFlashSaleProducts(rows = []) {
    if (!rows.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('flash_sale_products').insert(rows).select();
      if (error) throw error;
      return data || [];
    }
    const prepared = rows.map((r) => ({ ...r, created_at: toDbTimestamp(new Date()) }));
    return insertManyAndReturn(getKnex(), 'flash_sale_products', prepared);
  }

  static async updateFlashSaleProductById(id, values) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from('flash_sale_products').update(values).eq('id', id);
      if (error) throw error;
      return;
    }
    await getKnex()('flash_sale_products').where({ id }).update(values);
  }

  static async incrementFlashSaleStock({ id = null, productId, variantId = null, qty }) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      let q = supabase.from('flash_sale_products').select('id, flash_stock').eq('product_id', productId);
      if (id) q = q.eq('id', id);
      q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      const { data } = await q.maybeSingle();
      if (data) {
        await supabase.from('flash_sale_products').update({ flash_stock: (data.flash_stock || 0) + amount }).eq('id', data.id);
      }
      return;
    }
    let qb = getKnex()('flash_sale_products').where({ product_id: productId });
    if (id) qb = qb.where({ id });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    await qb.increment('flash_stock', amount);
  }

  static async deleteFlashSaleProductsByIds(ids = []) {
    if (!ids.length) return;
    if (getProviderName() === 'supabase') {
      await supabase.from('flash_sale_products').delete().in('id', ids);
      return;
    }
    await getKnex()('flash_sale_products').whereIn('id', ids).delete();
  }

  static async deleteFlashSaleProductsByFlashSaleIds(flashSaleIds = []) {
    if (!flashSaleIds.length) return;
    if (getProviderName() === 'supabase') {
      await supabase.from('flash_sale_products').delete().in('flash_sale_id', flashSaleIds);
      return;
    }
    await getKnex()('flash_sale_products').whereIn('flash_sale_id', flashSaleIds).delete();
  }

  // ===== STORE DISCOUNTS =====
  static async createStoreDiscount(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('store_discounts').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    return insertAndReturn(getKnex(), 'store_discounts', {
      ...values,
      start_time: toDbTimestamp(values.start_time),
      end_time: toDbTimestamp(values.end_time),
      created_at: toDbTimestamp(new Date()),
    });
  }

  static async findStoreDiscountsByStoreId(storeId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('store_discounts')
        .select('*')
        .eq('store_id', storeId)
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('store_discounts').where({ store_id: storeId }).orderBy('start_time', 'asc');
  }

  static async findStoreDiscountById(id, storeId = null) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('store_discounts').select('*').eq('id', id);
      if (storeId) q = q.eq('store_id', storeId);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data || null;
    }
    let qb = getKnex()('store_discounts').where({ id });
    if (storeId) qb = qb.where({ store_id: storeId });
    return (await qb.first()) || null;
  }

  static async deleteStoreDiscountById(id) {
    if (getProviderName() === 'supabase') {
      await supabase.from('store_discounts').delete().eq('id', id);
      return;
    }
    await getKnex()('store_discounts').where({ id }).delete();
  }

  static async findStoreDiscountItemsByProductIds(productIds = []) {
    if (!productIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('store_discount_items')
        .select('product_id, variant_id, discount_percentage, stock, store_discounts!inner(id, name, start_time, end_time)')
        .in('product_id', productIds);
      if (error) throw error;
      return data || [];
    }

    const db = getKnex();
    const rows = await db('store_discount_items')
      .join('store_discounts', 'store_discount_items.discount_id', 'store_discounts.id')
      .whereIn('store_discount_items.product_id', productIds)
      .select(
        'store_discount_items.product_id',
        'store_discount_items.variant_id',
        'store_discount_items.discount_percentage',
        'store_discount_items.stock',
        'store_discounts.id as sd_id',
        'store_discounts.name as sd_name',
        'store_discounts.start_time as sd_start_time',
        'store_discounts.end_time as sd_end_time'
      );

    return rows.map((r) => ({
      product_id: r.product_id,
      variant_id: r.variant_id,
      discount_percentage: r.discount_percentage,
      stock: r.stock,
      store_discounts: {
        id: r.sd_id,
        name: r.sd_name,
        start_time: r.sd_start_time,
        end_time: r.sd_end_time,
      },
    }));
  }

  static async findStoreDiscountItemsByDiscountId(discountId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('store_discount_items')
        .select('*')
        .eq('discount_id', discountId)
        .order('id', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('store_discount_items').where({ discount_id: discountId }).orderBy('id', 'asc');
  }

  static async findAllStoreDiscountItemsDetailed() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('store_discount_items').select(`
        id, product_id, variant_id, stock, discount_percentage,
        store_discounts(id, name, start_time, end_time, store_id),
        products(id, product_name, product_description, stock, seller_name, product_image_url),
        product_variants(id, variant_name, variant_stock, variant_image_url)
      `);
      if (error) throw error;
      return data || [];
    }

    const db = getKnex();
    const items = await db('store_discount_items').select('*');
    if (!items.length) return [];
    const discountIds = [...new Set<any>(items.map((i) => i.discount_id).filter(Boolean))];
    const productIds = [...new Set<any>(items.map((i) => i.product_id).filter(Boolean))];
    const variantIds = [...new Set<any>(items.map((i) => i.variant_id).filter(Boolean))];

    const [discounts, products, variants] = await Promise.all([
      discountIds.length ? db('store_discounts').whereIn('id', discountIds) : [],
      productIds.length ? db('products').whereIn('id', productIds) : [],
      variantIds.length ? db('product_variants').whereIn('id', variantIds) : [],
    ]);
    const dMap = new Map<any, any>(discounts.map((d) => [d.id, d]));
    const pMap = new Map<any, any>(products.map((p) => [p.id, p]));
    const vMap = new Map<any, any>(variants.map((v) => [v.id, v]));

    return items.map((i) => ({
      ...i,
      store_discounts: dMap.get(i.discount_id) || null,
      products: pMap.get(i.product_id) || null,
      product_variants: i.variant_id ? vMap.get(i.variant_id) || null : null,
    }));
  }

  static async findStoreDiscountItem({ discountId, productId, variantId = null }) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('store_discount_items')
        .select('*')
        .eq('discount_id', discountId)
        .eq('product_id', productId);
      q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data || null;
    }
    let qb = getKnex()('store_discount_items').where({ discount_id: discountId, product_id: productId });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    return (await qb.first()) || null;
  }

  static async createStoreDiscountItems(rows = []) {
    if (!rows.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('store_discount_items').insert(rows).select();
      if (error) throw error;
      return data || [];
    }
    const prepared = rows.map((r) => ({ ...r, created_at: toDbTimestamp(new Date()) }));
    return insertManyAndReturn(getKnex(), 'store_discount_items', prepared);
  }

  static async updateStoreDiscountItemById(id, values) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from('store_discount_items').update(values).eq('id', id);
      if (error) throw error;
      return;
    }
    await getKnex()('store_discount_items').where({ id }).update(values);
  }

  static async incrementStoreDiscountStock({ id = null, productId, variantId = null, qty }) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      let q = supabase.from('store_discount_items').select('id, stock').eq('product_id', productId);
      if (id) q = q.eq('id', id);
      q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      const { data } = await q.maybeSingle();
      if (data) {
        await supabase.from('store_discount_items').update({ stock: (data.stock || 0) + amount }).eq('id', data.id);
      }
      return;
    }
    let qb = getKnex()('store_discount_items').where({ product_id: productId });
    if (id) qb = qb.where({ id });
    if (variantId) qb = qb.where({ variant_id: variantId });
    else qb = qb.whereNull('variant_id');
    await qb.increment('stock', amount);
  }

  static async deleteStoreDiscountItems({ discountId, productId = null, variantId = null }) {
    if (getProviderName() === 'supabase') {
      let q = supabase.from('store_discount_items').delete().eq('discount_id', discountId);
      if (productId) {
        q = q.eq('product_id', productId);
        q = variantId ? q.eq('variant_id', variantId) : q.is('variant_id', null);
      }
      const { error } = await q;
      if (error) throw error;
      return;
    }
    let qb = getKnex()('store_discount_items').where({ discount_id: discountId });
    if (productId) {
      qb = qb.where({ product_id: productId });
      if (variantId) qb = qb.where({ variant_id: variantId });
      else qb = qb.whereNull('variant_id');
    }
    await qb.delete();
  }
}

module.exports = DiscountModel;
