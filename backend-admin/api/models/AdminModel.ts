const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, toDbTimestamp, updateAndReturn } = require('../database/sqlUtils');

class AdminModel {
  static async findSuperadminByUsername(username) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('superadmin').select('*').eq('username', username).single();
      if (error) return null;
      return data;
    }
    return (await getKnex()('superadmin').where({ username }).first()) || null;
  }

  static async findSuperadminByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return null;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('superadmin')
        .select('*')
        .ilike('email', normalized)
        .maybeSingle();
      if (error) return null;
      return data;
    }
    return (
      (await getKnex()('superadmin')
        .whereRaw('LOWER(email) = ?', [normalized])
        .first()) || null
    );
  }

  static async listAdmins() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('superadmin')
        .select('id, username, email, role, created_at, updated_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('superadmin')
      .select('id', 'username', 'email', 'role', 'created_at', 'updated_at')
      .orderBy('created_at', 'desc');
  }

  static async createAdmin(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('superadmin')
        .insert(values)
        .select('id, username, email, role, created_at, updated_at')
        .single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'superadmin', {
      ...values,
      created_at: toDbTimestamp(new Date()),
      updated_at: toDbTimestamp(new Date()),
    });
    const { password: _pw, ...safe } = row;
    return safe;
  }

  static async updateAdmin(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('superadmin')
        .update(values)
        .eq('id', id)
        .select('id, username, email, role, created_at, updated_at')
        .single();
      if (error) throw error;
      return data;
    }
    const row = await updateAndReturn(getKnex(), 'superadmin', { id }, { ...values, updated_at: toDbTimestamp(new Date()) });
    if (!row) return null;
    const { password: _pw, ...safe } = row;
    return safe;
  }

  static async deleteAdmin(id) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from('superadmin').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    await getKnex()('superadmin').where({ id }).delete();
  }

  static async getStatsCounts() {
    if (getProviderName() === 'supabase') {
      const [sellers, categories, events] = await Promise.all([
        supabase.from('sellers').select('*', { count: 'exact', head: true }),
        supabase.from('categories').select('*', { count: 'exact', head: true }),
        supabase.from('events').select('*', { count: 'exact', head: true }),
      ]);
      return {
        sellers: sellers.count || 0,
        categories: categories.count || 0,
        events: events.count || 0,
      };
    }
    const db = getKnex();
    const [sellers, categories, events] = await Promise.all([
      db('sellers').count('* as cnt').first(),
      db('categories').count('* as cnt').first(),
      db('events').count('* as cnt').first(),
    ]);
    return {
      sellers: Number(sellers?.cnt || 0),
      categories: Number(categories?.cnt || 0),
      events: Number(events?.cnt || 0),
    };
  }

  static async getAnalytics() {
    if (getProviderName() === 'supabase') {
      const [sellersCount, categoriesCount, eventsCount, usersCount, productsCount, variantsCount, ordersCount, totalRevenue] =
        await Promise.all([
          supabase.from('sellers').select('*', { count: 'exact', head: true }),
          supabase.from('categories').select('*', { count: 'exact', head: true }),
          supabase.from('events').select('*', { count: 'exact', head: true }),
          supabase.from('users').select('*', { count: 'exact', head: true }),
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('product_variants').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('total_price').eq('status', 'diterima'),
        ]);
      const revenue = (totalRevenue.data || []).reduce((sum, o) => sum + parseFloat(o.total_price || 0), 0);
      return {
        sellers: sellersCount.count || 0,
        categories: categoriesCount.count || 0,
        events: eventsCount.count || 0,
        users: usersCount.count || 0,
        products: productsCount.count || 0,
        variants: variantsCount.count || 0,
        orders: ordersCount.count || 0,
        revenue,
      };
    }

    const db = getKnex();
    const [sellers, categories, events, users, products, variants, orders, revenueRow] = await Promise.all([
      db('sellers').count('* as cnt').first(),
      db('categories').count('* as cnt').first(),
      db('events').count('* as cnt').first(),
      db('users').count('* as cnt').first(),
      db('products').count('* as cnt').first(),
      db('product_variants').count('* as cnt').first(),
      db('orders').count('* as cnt').first(),
      db('orders').where({ status: 'diterima' }).sum('total_price as rev').first(),
    ]);
    return {
      sellers: Number(sellers?.cnt || 0),
      categories: Number(categories?.cnt || 0),
      events: Number(events?.cnt || 0),
      users: Number(users?.cnt || 0),
      products: Number(products?.cnt || 0),
      variants: Number(variants?.cnt || 0),
      orders: Number(orders?.cnt || 0),
      revenue: Number(revenueRow?.rev || 0),
    };
  }

  static async listSellerDeletionRequests() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_deletion_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const sellerIds = [...new Set<any>((data || []).map((r) => r.seller_id).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from('sellers').select('id, name, email, store_name, business_name').in('id', sellerIds)
        : { data: [] };
      const map = new Map<any, any>((sellers || []).map((s) => [s.id, s]));
      return (data || []).map((r) => ({ ...r, sellers: map.get(r.seller_id) || null }));
    }

    const db = getKnex();
    const rows = await db('seller_deletion_requests').orderBy('created_at', 'desc');
    const sellerIds = [...new Set<any>(rows.map((r) => r.seller_id).filter(Boolean))];
    const sellers = sellerIds.length
      ? await db('sellers').select('id', 'name', 'email', 'store_name', 'business_name').whereIn('id', sellerIds)
      : [];
    const map = new Map<any, any>(sellers.map((s) => [s.id, s]));
    return rows.map((r) => ({ ...r, sellers: map.get(r.seller_id) || null }));
  }

  static async createSellerDeletionRequest(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('seller_deletion_requests').insert(values).select().single();
      if (error) throw error;
      return data;
    }
    return insertAndReturn(getKnex(), 'seller_deletion_requests', {
      ...values,
      created_at: toDbTimestamp(values.created_at || new Date()),
      updated_at: toDbTimestamp(values.updated_at || new Date()),
    });
  }

  static async updateSellerDeletionRequest(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_deletion_requests')
        .update(values)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return updateAndReturn(getKnex(), 'seller_deletion_requests', { id }, {
      ...values,
      updated_at: toDbTimestamp(values.updated_at || new Date()),
    });
  }

  static async listAllSellerBalanceTransactions() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balance_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      const sellerIds = [...new Set<any>((data || []).map((t) => t.seller_id).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from('sellers').select('id, name, store_name').in('id', sellerIds)
        : { data: [] };
      const map = new Map<any, any>((sellers || []).map((s) => [s.id, s]));
      return (data || []).map((t) => ({ ...t, sellers: map.get(t.seller_id) || null }));
    }

    const db = getKnex();
    const rows = await db('seller_balance_transactions').orderBy('created_at', 'desc').limit(100);
    const sellerIds = [...new Set<any>(rows.map((t) => t.seller_id).filter(Boolean))];
    const sellers = sellerIds.length
      ? await db('sellers').select('id', 'name', 'store_name').whereIn('id', sellerIds)
      : [];
    const map = new Map<any, any>(sellers.map((s) => [s.id, s]));
    return rows.map((t) => ({ ...t, sellers: map.get(t.seller_id) || null }));
  }

  static async listAllSellerBalances() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balances')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      const sellerIds = [...new Set<any>((data || []).map((b) => b.seller_id).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from('sellers').select('id, name, store_name, email').in('id', sellerIds)
        : { data: [] };
      const map = new Map<any, any>((sellers || []).map((s) => [s.id, s]));
      return (data || []).map((b) => ({ ...b, sellers: map.get(b.seller_id) || null }));
    }

    const db = getKnex();
    const rows = await db('seller_balances').orderBy('updated_at', 'desc');
    const sellerIds = [...new Set<any>(rows.map((b) => b.seller_id).filter(Boolean))];
    const sellers = sellerIds.length
      ? await db('sellers').select('id', 'name', 'store_name', 'email').whereIn('id', sellerIds)
      : [];
    const map = new Map<any, any>(sellers.map((s) => [s.id, s]));
    return rows.map((b) => ({ ...b, sellers: map.get(b.seller_id) || null }));
  }
}

module.exports = AdminModel;
