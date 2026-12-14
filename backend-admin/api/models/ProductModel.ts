const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  fromDbArray,
  fromDbBoolean,
  insertAndReturn,
  insertManyAndReturn,
  parseJson,
  toDbArray,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');

function normalizeProductImage(val) {
  if (!val) return val;
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      const parsed = parseJson(trimmed, null);
      if (Array.isArray(parsed)) return parsed;
    }
  }
  return val;
}

function normalizeProduct(row) {
  if (!row) return null;
  return {
    ...row,
    product_image_url: normalizeProductImage(row.product_image_url),
    keywords: fromDbArray(row.keywords, []),
    product_data: parseJson(row.product_data, row.product_data || null),
  };
}

function normalizeVariant(row) {
  if (!row) return null;
  return {
    ...row,
    variant_data: parseJson(row.variant_data, row.variant_data || null),
  };
}

function normalizeSellerJoin(seller) {
  if (!seller) return null;
  return {
    ...seller,
    is_delivery_available: fromDbBoolean(seller.is_delivery_available),
  };
}

class ProductModel {
  static async attachSellerAndRatings(products, { includeOrderItems = false } = {}) {
    if (!products.length) return [];
    const db = getKnex();
    const productIds = products.map((p) => p.id);
    const sellerIds = [...new Set<any>(products.map((p) => p.seller_id).filter(Boolean))];

    const [sellers, ratings, orderItems] = await Promise.all([
      sellerIds.length
        ? db('sellers')
            .select(
              'id',
              'name',
              'email',
              'phone',
              'store_name',
              'store_address',
              'store_image_url',
              'business_name',
              'is_delivery_available',
              'delivery_fee',
              'latitude',
              'longitude'
            )
            .whereIn('id', sellerIds)
        : Promise.resolve([]),
      db('ratings').select('product_id', 'rating').whereIn('product_id', productIds),
      includeOrderItems
        ? db('order_items').select('product_id', 'quantity').whereIn('product_id', productIds)
        : Promise.resolve([]),
    ]);

    const sellerMap = new Map<any, any>(sellers.map((s) => [s.id, normalizeSellerJoin(s)]));
    const ratingMap = new Map<any, any>();
    for (const r of ratings) {
      if (!ratingMap.has(r.product_id)) ratingMap.set(r.product_id, []);
      ratingMap.get(r.product_id).push({ rating: Number(r.rating) });
    }
    const orderItemMap = new Map<any, any>();
    for (const oi of orderItems) {
      if (!orderItemMap.has(oi.product_id)) orderItemMap.set(oi.product_id, []);
      orderItemMap.get(oi.product_id).push({ quantity: Number(oi.quantity || 0) });
    }

    return products.map((p) => {
      const normalized = normalizeProduct(p);
      const seller = sellerMap.get(normalized.seller_id) || {};
      return {
        ...normalized,
        seller,
        sellers: seller,
        ratings: ratingMap.get(normalized.id) || [],
        ...(includeOrderItems ? { order_items: orderItemMap.get(normalized.id) || [] } : {}),
      };
    });
  }

  static async findAllWithDetails({ categoryId = null, sellerId = null, limit = null, offset = 0, includeOrderItems = false } = {}) {
    if (getProviderName() === 'supabase') {
      const orderSelect = includeOrderItems ? 'order_items!left(quantity),' : '';
      let q = supabase.from('products').select(`
        *,
        ratings!left(rating),
        ${orderSelect}
        seller:sellers(id, name, email, phone, store_name, store_address, store_image_url, business_name, is_delivery_available, delivery_fee)
      `);
      if (categoryId) q = q.eq('category_id', categoryId);
      if (sellerId) q = q.eq('seller_id', sellerId);
      if (limit != null) q = q.range(Number(offset), Number(offset) + Number(limit) - 1);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map((p) => ({ ...p, sellers: p.seller }));
    }

    let qb = getKnex()('products').select('*');
    if (categoryId) qb = qb.where({ category_id: categoryId });
    if (sellerId) qb = qb.where({ seller_id: sellerId });
    if (limit != null) qb = qb.limit(Number(limit)).offset(Number(offset));
    const rows = await qb;
    return this.attachSellerAndRatings(rows, { includeOrderItems });
  }

  static async findById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          seller:sellers(id, name, email, phone, store_name, store_address, store_image_url, is_delivery_available, delivery_fee)
        `)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data ? { ...data, sellers: data.seller } : null;
    }

    const row = await getKnex()('products').where({ id }).first();
    if (!row) return null;
    const [enriched] = await this.attachSellerAndRatings([row]);
    return enriched;
  }

  static async findByIdAndSeller(id, sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .eq('seller_id', sellerId)
        .maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()('products').where({ id, seller_id: sellerId }).first();
    return normalizeProduct(row);
  }

  static async findByIds(ids = [], columns = '*') {
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from('products').select(sel).in('id', ids);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('products').select(columns).whereIn('id', ids);
    return rows.map(normalizeProduct);
  }

  static async findBySellerId(sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('products').select('*').eq('seller_id', sellerId);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('products').where({ seller_id: sellerId });
    return rows.map(normalizeProduct);
  }

  static async findRelatedByKeywords(keywords = [], excludeId, limit = 10) {
    if (!keywords.length) return [];
    if (getProviderName() === 'supabase') {
      const orFilter = keywords.map((kw) => `product_name.ilike.%${kw}%`).join(',');
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          ratings!left(rating),
          seller:sellers(id, name, email, phone, store_name, store_address, store_image_url, is_delivery_available, delivery_fee)
        `)
        .or(orFilter)
        .neq('id', excludeId)
        .limit(limit);
      if (error) throw error;
      return data || [];
    }

    const rows = await getKnex()('products')
      .whereNot('id', excludeId)
      .andWhere((qb) => {
        keywords.forEach((kw, idx) => {
          const method = idx === 0 ? 'whereRaw' : 'orWhereRaw';
          qb[method]('LOWER(product_name) LIKE LOWER(?)', [`%${kw}%`]);
        });
      })
      .limit(limit);
    return this.attachSellerAndRatings(rows);
  }

  static async searchProducts({ query, keywords = [], limit = 20, offset = 0 }) {
    if (getProviderName() === 'supabase') {
      const searchTerm = `%${String(query || '').toLowerCase()}%`;
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          sellers!inner(id, store_name, name, business_name, is_delivery_available, delivery_fee),
          ratings!left(rating)
        `)
        .or(`keywords.cs.{${keywords.join(',')}},seller_name.ilike.${searchTerm}`)
        .range(Number(offset), Number(offset) + Number(limit) - 1);
      if (error) throw error;
      return data || [];
    }

    const db = getKnex();
    const searchTerm = `%${String(query || '').toLowerCase()}%`;
    // Match seller_name, product_name, or serialized keywords safely across Postgres/MySQL/SQLite
    const candidates = await db('products').select('*');
    const matched = candidates.filter((p) => {
      const sellerNameMatch = (p.seller_name || '').toLowerCase().includes(String(query || '').toLowerCase());
      const prodNameMatch = (p.product_name || '').toLowerCase().includes(String(query || '').toLowerCase());
      const prodKeywords = fromDbArray(p.keywords, []).map((k) => String(k).toLowerCase());
      const kwMatch = keywords.some((kw) => prodKeywords.includes(kw.toLowerCase()));
      return sellerNameMatch || prodNameMatch || kwMatch;
    });
    const paged = matched.slice(Number(offset), Number(offset) + Number(limit));
    return this.attachSellerAndRatings(paged);
  }

  static async searchByNameOrSeller({ searchTerm, limit = null }) {
    if (getProviderName() === 'supabase') {
      let q1 = supabase
        .from('products')
        .select(`*, sellers!inner(id, store_name, name, business_name, email, is_delivery_available, delivery_fee), ratings!left(rating)`)
        .ilike('product_name', searchTerm);
      let q2 = supabase
        .from('products')
        .select(`*, sellers!inner(id, store_name, name, business_name, email, is_delivery_available, delivery_fee), ratings!left(rating)`)
        .ilike('sellers.store_name', searchTerm);
      if (limit != null) {
        q1 = q1.limit(Number(limit));
        q2 = q2.limit(Number(limit));
      }
      const [r1, r2] = await Promise.all([q1, q2]);
      if (r1.error) throw r1.error;
      if (r2.error) throw r2.error;
      return { byProductName: r1.data || [], bySellerStoreName: r2.data || [] };
    }

    const db = getKnex();
    let qb1 = db('products').whereRaw('LOWER(product_name) LIKE LOWER(?)', [searchTerm]);
    let qb2 = db('products')
      .join('sellers', 'products.seller_id', 'sellers.id')
      .whereRaw('LOWER(sellers.store_name) LIKE LOWER(?)', [searchTerm])
      .select('products.*');
    if (limit != null) {
      qb1 = qb1.limit(Number(limit));
      qb2 = qb2.limit(Number(limit));
    }
    const [rows1, rows2] = await Promise.all([qb1, qb2]);
    const [byProductName, bySellerStoreName] = await Promise.all([
      this.attachSellerAndRatings(rows1),
      this.attachSellerAndRatings(rows2),
    ]);
    return { byProductName, bySellerStoreName };
  }

  static async create(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('products').insert([values]).select().single();
      if (error) throw error;
      return data;
    }

    const dbValues = {
      ...values,
      product_image_url: Array.isArray(values.product_image_url)
        ? JSON.stringify(values.product_image_url)
        : values.product_image_url,
      keywords: toDbArray(values.keywords || []),
      product_data: values.product_data ? toDbJson(values.product_data) : null,
      created_at: toDbTimestamp(new Date()),
    };
    const row = await insertAndReturn(getKnex(), 'products', dbValues);
    return normalizeProduct(row);
  }

  static async updateById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('products').update(values).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }

    const dbValues = { ...values };
    if (dbValues.product_image_url !== undefined && Array.isArray(dbValues.product_image_url)) {
      dbValues.product_image_url = JSON.stringify(dbValues.product_image_url);
    }
    if (dbValues.keywords !== undefined) {
      dbValues.keywords = toDbArray(dbValues.keywords);
    }
    if (dbValues.product_data !== undefined) {
      dbValues.product_data = toDbJson(dbValues.product_data);
    }
    const row = await updateAndReturn(getKnex(), 'products', { id }, dbValues);
    return normalizeProduct(row);
  }

  static async updateSellerNameBySellerId(sellerId, sellerName) {
    if (getProviderName() === 'supabase') {
      await supabase.from('products').update({ seller_name: sellerName }).eq('seller_id', sellerId);
      return;
    }
    await getKnex()('products').where({ seller_id: sellerId }).update({ seller_name: sellerName });
  }

  static async deleteById(id) {
    if (getProviderName() === 'supabase') {
      await supabase.from('products').delete().eq('id', id);
      return;
    }
    await getKnex()('products').where({ id }).delete();
  }

  // ===== Variants =====
  static async findVariantsByProductIds(productIds = []) {
    if (!productIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('product_variants').select('*').in('product_id', productIds);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('product_variants').whereIn('product_id', productIds);
    return rows.map(normalizeVariant);
  }

  static async findVariantById(variantId) {
    if (!variantId) return null;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('product_variants').select('*').eq('id', variantId).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()('product_variants').where({ id: variantId }).first();
    return normalizeVariant(row);
  }

  static async findVariantsByIds(variantIds = []) {
    if (!variantIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('product_variants').select('*').in('id', variantIds);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('product_variants').whereIn('id', variantIds);
    return rows.map(normalizeVariant);
  }

  static async searchVariantsByName(searchTerm) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('product_variants')
        .select('product_id, variant_name')
        .ilike('variant_name', searchTerm);
      if (error) throw error;
      return data || [];
    }
    return getKnex()('product_variants')
      .select('product_id', 'variant_name')
      .whereRaw('LOWER(variant_name) LIKE LOWER(?)', [searchTerm]);
  }

  static async createVariants(variantsList = []) {
    if (!variantsList.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('product_variants').insert(variantsList).select();
      if (error) throw error;
      return data || [];
    }
    const prepared = variantsList.map((v) => ({
      ...v,
      variant_data: v.variant_data ? toDbJson(v.variant_data) : null,
      created_at: toDbTimestamp(new Date()),
    }));
    const rows = await insertManyAndReturn(getKnex(), 'product_variants', prepared);
    return rows.map(normalizeVariant);
  }

  static async updateVariantById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('product_variants').update(values).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = { ...values };
    if (dbValues.variant_data !== undefined) {
      dbValues.variant_data = toDbJson(dbValues.variant_data);
    }
    const row = await updateAndReturn(getKnex(), 'product_variants', { id }, dbValues);
    return normalizeVariant(row);
  }

  static async deleteVariantById(id) {
    if (getProviderName() === 'supabase') {
      await supabase.from('product_variants').delete().eq('id', id);
      return;
    }
    await getKnex()('product_variants').where({ id }).delete();
  }

  static async deleteVariantsByProductId(productId) {
    if (getProviderName() === 'supabase') {
      await supabase.from('product_variants').delete().eq('product_id', productId);
      return;
    }
    await getKnex()('product_variants').where({ product_id: productId }).delete();
  }

  // ===== Atomic Stock Helpers =====
  static async incrementProductStock(productId, qty, tx = null) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('increment_stock', { p_id: productId, qty: amount });
      if (error) {
        const current = await this.findById(productId);
        if (current) {
          await supabase.from('products').update({ stock: (current.stock || 0) + amount }).eq('id', productId);
        }
      }
      return;
    }
    const db = tx || getKnex();
    await db('products').where({ id: productId }).increment('stock', amount);
  }

  static async decrementProductStock(productId, qty, tx = null) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('decrement_stock', { p_id: productId, qty: amount });
      if (error) throw error;
      return;
    }
    const db = tx || getKnex();
    const updated = await db('products')
      .where({ id: productId })
      .andWhere('stock', '>=', amount)
      .decrement('stock', amount);
    if (!updated) throw new Error(`Stok produk ${productId} tidak mencukupi`);
  }

  static async incrementVariantStock(variantId, qty, tx = null) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('increment_variant_stock', { p_variant_id: variantId, qty: amount });
      if (error) {
        const current = await this.findVariantById(variantId);
        if (current) {
          await supabase
            .from('product_variants')
            .update({ variant_stock: (current.variant_stock || 0) + amount })
            .eq('id', variantId);
        }
      }
      return;
    }
    const db = tx || getKnex();
    await db('product_variants').where({ id: variantId }).increment('variant_stock', amount);
  }

  static async decrementVariantStock(variantId, qty, tx = null) {
    const amount = Number(qty || 0);
    if (!amount) return;
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('decrement_variant_stock', { p_variant_id: variantId, qty: amount });
      if (error) throw error;
      return;
    }
    const db = tx || getKnex();
    const updated = await db('product_variants')
      .where({ id: variantId })
      .andWhere('variant_stock', '>=', amount)
      .decrement('variant_stock', amount);
    if (!updated) throw new Error(`Stok variant ${variantId} tidak mencukupi`);
  }
}

module.exports = ProductModel;
