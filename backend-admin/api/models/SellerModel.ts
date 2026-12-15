const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  fromDbBoolean,
  insertAndReturn,
  runTransaction,
  toDbBoolean,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');

const TABLE = 'sellers';

function normalizeSeller(row) {
  if (!row) return null;
  return {
    ...row,
    is_delivery_available: fromDbBoolean(row.is_delivery_available),
    is_deleted: fromDbBoolean(row.is_deleted),
  };
}

class SellerModel {
  static async findAll(columns = '*') {
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()(TABLE).select(columns);
    return rows.map(normalizeSeller);
  }

  static async findById(id, columns = '*') {
    if (!id) return null;
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel).eq('id', id).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()(TABLE).select(columns).where({ id }).first();
    return normalizeSeller(row);
  }

  static async findByIds(ids = [], columns = '*') {
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel).in('id', ids);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()(TABLE).select(columns).whereIn('id', ids);
    return rows.map(normalizeSeller);
  }

  static async findByEmail(email, columns = '*') {
    if (!email) return null;
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel).ilike('email', email).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()(TABLE)
      .select(columns)
      .whereRaw('LOWER(email) = LOWER(?)', [email])
      .first();
    return normalizeSeller(row);
  }

  static async searchByName(queryText, { limit = 20, offset = 0, columns = '*' } = {}) {
    const pattern = `%${String(queryText || '').toLowerCase()}%`;
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      let q = supabase
        .from(TABLE)
        .select(sel)
        .or(`store_name.ilike.${pattern},name.ilike.${pattern},business_name.ilike.${pattern}`);
      if (limit != null) q = q.range(Number(offset), Number(offset) + Number(limit) - 1);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()(TABLE)
      .select(columns)
      .where((b) => {
        b.whereRaw('LOWER(store_name) LIKE LOWER(?)', [pattern])
          .orWhereRaw('LOWER(name) LIKE LOWER(?)', [pattern])
          .orWhereRaw('LOWER(business_name) LIKE LOWER(?)', [pattern]);
      });
    if (limit != null) qb = qb.limit(Number(limit)).offset(Number(offset));
    const rows = await qb;
    return rows.map(normalizeSeller);
  }

  static async searchByStoreName(queryText, { limit = 10, columns = 'id, store_name' } = {}) {
    const pattern = `%${String(queryText || '').toLowerCase()}%`;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select(columns)
        .ilike('store_name', pattern)
        .limit(Number(limit));
      if (error) throw error;
      return data || [];
    }
    const cols = typeof columns === 'string' ? columns.split(',').map((c) => c.trim()) : columns;
    const rows = await getKnex()(TABLE)
      .select(cols)
      .whereRaw('LOWER(store_name) LIKE LOWER(?)', [pattern])
      .limit(Number(limit));
    return rows.map(normalizeSeller);
  }

  static async create(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = {
      ...values,
      is_delivery_available: toDbBoolean(values.is_delivery_available),
      is_deleted: values.is_deleted !== undefined ? toDbBoolean(values.is_deleted) : toDbBoolean(false),
      created_at: toDbTimestamp(new Date()),
      updated_at: toDbTimestamp(new Date()),
    };
    const row = await insertAndReturn(getKnex(), TABLE, dbValues);
    return normalizeSeller(row);
  }

  static async updateById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).update(values).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = { ...values, updated_at: toDbTimestamp(new Date()) };
    if (dbValues.is_delivery_available !== undefined) {
      dbValues.is_delivery_available = toDbBoolean(dbValues.is_delivery_available);
    }
    if (dbValues.is_deleted !== undefined) {
      dbValues.is_deleted = toDbBoolean(dbValues.is_deleted);
    }
    if (dbValues.deletion_request_date !== undefined) {
      dbValues.deletion_request_date = toDbTimestamp(dbValues.deletion_request_date);
    }
    const row = await updateAndReturn(getKnex(), TABLE, { id }, dbValues);
    return normalizeSeller(row);
  }

  static async deleteWithMode(sellerId, mode = 'account-only') {
    if (getProviderName() === 'supabase') {
      const { data: orders } = await supabase.from('orders').select('id').eq('seller_id', sellerId);
      const orderIds = (orders || []).map((o) => o.id);
      const { data: products } = await supabase.from('products').select('id').eq('seller_id', sellerId);
      const productIds = (products || []).map((p) => p.id);
      const { data: storeDiscounts } = await supabase.from('store_discounts').select('id').eq('store_id', sellerId);
      const storeDiscountIds = (storeDiscounts || []).map((s) => s.id);
      const { data: flashSaleProducts } = await supabase.from('flash_sale_products').select('flash_sale_id').eq('seller_id', sellerId);
      const flashSaleIds = [...new Set<any>((flashSaleProducts || []).map((f) => f.flash_sale_id))];
      const { data: eventProducts } = await supabase.from('event_products').select('event_id').eq('seller_id', sellerId);
      const eventIds = [...new Set<any>((eventProducts || []).map((e) => e.event_id))];

      if (['orders', 'all', 'full'].includes(mode) && orderIds.length) {
        await supabase.from('order_items').delete().in('order_id', orderIds);
        await supabase.from('orders').delete().eq('seller_id', sellerId);
      }
      if (['products', 'all', 'full'].includes(mode) && productIds.length) {
        await supabase.from('product_variants').delete().in('product_id', productIds);
        await supabase.from('products').delete().eq('seller_id', sellerId);
      }
      if (mode === 'full') {
        if (storeDiscountIds.length) {
          await supabase.from('store_discount_items').delete().in('discount_id', storeDiscountIds);
          await supabase.from('store_discounts').delete().eq('store_id', sellerId);
        }
        if (flashSaleIds.length) {
          await supabase.from('flash_sale_products').delete().eq('seller_id', sellerId);
          await supabase.from('flash_sales').delete().in('id', flashSaleIds);
        }
        if (eventIds.length) {
          await supabase.from('event_products').delete().eq('seller_id', sellerId);
          await supabase.from('events').delete().in('id', eventIds);
        }
      }
      if (mode === 'account-only') {
        if (orderIds.length) await supabase.from('orders').update({ seller_id: null }).eq('seller_id', sellerId);
        if (productIds.length) await supabase.from('products').update({ seller_id: null }).eq('seller_id', sellerId);
      }
      await supabase.from(TABLE).delete().eq('id', sellerId);
      return;
    }

    await runTransaction(async (tx) => {
      const orders = await tx('orders').select('id').where({ seller_id: sellerId });
      const orderIds = orders.map((o) => o.id);
      const products = await tx('products').select('id').where({ seller_id: sellerId });
      const productIds = products.map((p) => p.id);
      const storeDiscounts = await tx('store_discounts').select('id').where({ store_id: sellerId });
      const storeDiscountIds = storeDiscounts.map((s) => s.id);
      const flashSaleProducts = await tx('flash_sale_products').select('flash_sale_id').where({ seller_id: sellerId });
      const flashSaleIds = [...new Set<any>(flashSaleProducts.map((f) => f.flash_sale_id))];
      const eventProducts = await tx('event_products').select('event_id').where({ seller_id: sellerId });
      const eventIds = [...new Set<any>(eventProducts.map((e) => e.event_id))];

      if (['orders', 'all', 'full'].includes(mode) && orderIds.length) {
        await tx('order_items').whereIn('order_id', orderIds).delete();
        await tx('orders').where({ seller_id: sellerId }).delete();
      }
      if (['products', 'all', 'full'].includes(mode) && productIds.length) {
        await tx('product_variants').whereIn('product_id', productIds).delete();
        await tx('products').where({ seller_id: sellerId }).delete();
      }
      if (mode === 'full') {
        if (storeDiscountIds.length) {
          await tx('store_discount_items').whereIn('discount_id', storeDiscountIds).delete();
          await tx('store_discounts').where({ store_id: sellerId }).delete();
        }
        if (flashSaleIds.length) {
          await tx('flash_sale_products').where({ seller_id: sellerId }).delete();
          await tx('flash_sales').whereIn('id', flashSaleIds).delete();
        }
        if (eventIds.length) {
          await tx('event_products').where({ seller_id: sellerId }).delete();
          await tx('events').whereIn('id', eventIds).delete();
        }
      }
      if (mode === 'account-only') {
        if (orderIds.length) await tx('orders').where({ seller_id: sellerId }).update({ seller_id: null });
        if (productIds.length) await tx('products').where({ seller_id: sellerId }).update({ seller_id: null });
      }
      await tx('seller_balances').where({ seller_id: sellerId }).delete();
      await tx(TABLE).where({ id: sellerId }).delete();
    });
  }
}

module.exports = SellerModel;
