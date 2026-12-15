const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, parseJson, toDbJson, toDbTimestamp } = require('../database/sqlUtils');

function normalizeRating(row) {
  if (!row) return null;
  return {
    ...row,
    rating: Number(row.rating),
    review_images: parseJson(row.review_images, row.review_images || []),
    product_snapshot: parseJson(row.product_snapshot, row.product_snapshot || null),
  };
}

class RatingModel {
  static async attachRepliesAndUsers(ratings = [], { includeUsers = false, includeSellerOnReply = false } = {}) {
    if (!ratings.length) return [];
    const db = getKnex();
    const ratingIds = ratings.map((r) => r.id);
    const userIds = includeUsers ? [...new Set<any>(ratings.map((r) => r.user_id).filter(Boolean))] : [];

    const [replies, users] = await Promise.all([
      db('rating_replies').whereIn('rating_id', ratingIds),
      userIds.length ? db('users').select('id', 'username', 'avatar').whereIn('id', userIds) : [],
    ]);

    let sellerMap = new Map<any, any>();
    if (includeSellerOnReply && replies.length) {
      const sellerIds = [...new Set<any>(replies.map((rp) => rp.seller_id).filter(Boolean))];
      if (sellerIds.length) {
        const sellers = await db('sellers').select('id', 'store_name', 'store_image_url').whereIn('id', sellerIds);
        sellerMap = new Map<any, any>(sellers.map((s) => [s.id, s]));
      }
    }

    const replyMap = new Map<any, any>();
    for (const rp of replies) {
      if (!replyMap.has(rp.rating_id)) replyMap.set(rp.rating_id, []);
      replyMap.get(rp.rating_id).push({
        id: rp.id,
        reply_text: rp.reply_text,
        created_at: rp.created_at,
        seller_id: rp.seller_id,
        ...(includeSellerOnReply ? { sellers: sellerMap.get(rp.seller_id) || null } : {}),
      });
    }
    const userMap = new Map<any, any>(users.map((u) => [u.id, u]));

    return ratings.map((r) => {
      const norm = normalizeRating(r);
      return {
        ...norm,
        rating_replies: replyMap.get(norm.id) || [],
        ...(includeUsers ? { users: userMap.get(norm.user_id) || null } : {}),
      };
    });
  }

  static async findAllWithSeller() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('ratings')
        .select('id, rating, product_id, products!inner(id, seller_id)');
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('ratings')
      .join('products', 'ratings.product_id', 'products.id')
      .select('ratings.id', 'ratings.rating', 'ratings.product_id', 'products.seller_id as product_seller_id');
    return rows.map((r) => ({
      id: r.id,
      rating: Number(r.rating),
      product_id: r.product_id,
      products: { id: r.product_id, seller_id: r.product_seller_id },
    }));
  }

  static async findByOrderItemAndUser(orderItemId, userId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('ratings')
        .select('id')
        .eq('order_item_id', orderItemId)
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return data || null;
    }
    return (await getKnex()('ratings').select('id').where({ order_item_id: orderItemId, user_id: userId }).first()) || null;
  }

  static async create(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('ratings').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'ratings', {
      ...values,
      review_images: toDbJson(values.review_images || []),
      product_snapshot: toDbJson(values.product_snapshot || null),
      created_at: toDbTimestamp(new Date()),
    });
    return normalizeRating(row);
  }

  static async findByUserId(userId, orderId = null) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('ratings')
        .select(`
          id, order_id, order_item_id, product_id, variant_id, rating, review_text, review_images, created_at, product_snapshot,
          rating_replies(id, reply_text, created_at, seller_id, sellers(id, store_name, store_image_url))
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (orderId) q = q.eq('order_id', orderId);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }

    let qb = getKnex()('ratings').where({ user_id: userId }).orderBy('created_at', 'desc');
    if (orderId) qb = qb.where({ order_id: orderId });
    const rows = await qb;
    return this.attachRepliesAndUsers(rows, { includeSellerOnReply: true });
  }

  static async findByUserAndOrderIds(userId, orderIds = []) {
    if (!orderIds.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('ratings')
        .select(`
          id, order_id, order_item_id, product_id, variant_id, rating, review_text, review_images, created_at, product_snapshot,
          rating_replies(id, reply_text, created_at, seller_id, sellers(id, store_name, store_image_url))
        `)
        .eq('user_id', userId)
        .in('order_id', orderIds);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('ratings').where({ user_id: userId }).whereIn('order_id', orderIds);
    return this.attachRepliesAndUsers(rows, { includeSellerOnReply: true });
  }

  static async findByProductId(productId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('ratings')
        .select(`
          id, rating, review_text, review_images, created_at, user_id,
          users(id, username, avatar),
          rating_replies(id, reply_text, created_at, seller_id, sellers(id, store_name, store_image_url))
        `)
        .eq('product_id', productId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()('ratings').where({ product_id: productId }).orderBy('created_at', 'desc');
    return this.attachRepliesAndUsers(rows, { includeUsers: true, includeSellerOnReply: true });
  }

  static async findBySellerId(sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('ratings')
        .select(`
          id, rating, review_text, review_images, created_at, product_id, user_id,
          users(id, username, avatar),
          products!inner(id, product_name, seller_id)
        `)
        .eq('products.seller_id', sellerId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }

    const db = getKnex();
    const rows = await db('ratings')
      .join('products', 'ratings.product_id', 'products.id')
      .where('products.seller_id', sellerId)
      .select('ratings.*', 'products.product_name', 'products.seller_id as product_seller_id')
      .orderBy('ratings.created_at', 'desc');
    const enriched = await this.attachRepliesAndUsers(rows, { includeUsers: true });
    return enriched.map((r) => ({
      ...r,
      products: { id: r.product_id, product_name: r.product_name, seller_id: r.product_seller_id },
    }));
  }

  static async findSellerPortalRatings(sellerId) {
    if (getProviderName() === 'supabase') {
      const { data: ratingsByOrders, error: orderError } = await supabase
        .from('ratings')
        .select('id, rating, review_text, review_images, created_at, product_snapshot, rating_replies(reply_text, created_at), orders!inner(seller_id)')
        .eq('orders.seller_id', sellerId)
        .order('created_at', { ascending: false });
      if (orderError) throw orderError;

      const { data: orphanRows, error: orphanErr } = await supabase
        .from('ratings')
        .select('id, product_snapshot')
        .is('order_id', null);
      if (orphanErr) throw orphanErr;

      const orphanProductIds = [...new Set<any>((orphanRows || []).map((r) => r.product_snapshot?.product_id).filter(Boolean))];
      let ratingsBySnapshot = [];
      if (orphanProductIds.length) {
        const { data: products } = await supabase
          .from('products')
          .select('id')
          .eq('seller_id', sellerId)
          .in('id', orphanProductIds);
        const validIds = (products || []).map((p) => p.id);
        if (validIds.length) {
          const { data: orphanRatings } = await supabase
            .from('ratings')
            .select('id, rating, review_text, review_images, created_at, product_snapshot, rating_replies(reply_text, created_at)')
            .in('product_snapshot->>product_id', validIds);
          ratingsBySnapshot = orphanRatings || [];
        }
      }
      return [...(ratingsByOrders || []), ...ratingsBySnapshot].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    const db = getKnex();
    const byOrders = await db('ratings')
      .join('orders', 'ratings.order_id', 'orders.id')
      .where('orders.seller_id', sellerId)
      .select('ratings.*')
      .orderBy('ratings.created_at', 'desc');

    const orphanAll = await db('ratings').whereNull('order_id');
    const sellerProducts = await db('products').select('id').where({ seller_id: sellerId });
    const sellerProdSet = new Set<any>(sellerProducts.map((p) => p.id));
    const orphanOwned = orphanAll.filter((r) => {
      const snap = parseJson(r.product_snapshot, r.product_snapshot);
      return snap?.product_id && sellerProdSet.has(snap.product_id);
    });

    const combined = await this.attachRepliesAndUsers([...byOrders, ...orphanOwned]);
    return combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  static async findRatingForSellerReply(ratingId, sellerId) {
    if (getProviderName() === 'supabase') {
      const { data: rating } = await supabase
        .from('ratings')
        .select('id, order_id, product_snapshot, orders!inner(seller_id)')
        .eq('id', ratingId)
        .eq('orders.seller_id', sellerId)
        .maybeSingle();
      if (rating) return rating;

      const { data: orphan } = await supabase
        .from('ratings')
        .select('id, product_snapshot')
        .eq('id', ratingId)
        .is('order_id', null)
        .maybeSingle();
      if (!orphan?.product_snapshot?.product_id) return null;

      const { data: prod } = await supabase
        .from('products')
        .select('id')
        .eq('id', orphan.product_snapshot.product_id)
        .eq('seller_id', sellerId)
        .maybeSingle();
      return prod ? orphan : null;
    }

    const db = getKnex();
    const viaOrder = await db('ratings')
      .join('orders', 'ratings.order_id', 'orders.id')
      .where('ratings.id', ratingId)
      .andWhere('orders.seller_id', sellerId)
      .select('ratings.*')
      .first();
    if (viaOrder) {
      const [enriched] = await this.attachRepliesAndUsers([viaOrder]);
      return enriched;
    }

    const orphan = await db('ratings').where({ id: ratingId }).whereNull('order_id').first();
    if (!orphan) return null;
    const snap = parseJson(orphan.product_snapshot, orphan.product_snapshot);
    if (!snap?.product_id) return null;
    const prod = await db('products').select('id').where({ id: snap.product_id, seller_id: sellerId }).first();
    if (!prod) return null;
    const [enriched] = await this.attachRepliesAndUsers([orphan]);
    return enriched;
  }

  static async findReplyByRatingId(ratingId) {
    if (getProviderName() === 'supabase') {
      const { data } = await supabase.from('rating_replies').select('id').eq('rating_id', ratingId).maybeSingle();
      return data || null;
    }
    return (await getKnex()('rating_replies').select('id').where({ rating_id: ratingId }).first()) || null;
  }

  static async createReply({ rating_id, seller_id, reply_text }) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('rating_replies')
        .insert([{ rating_id, seller_id, reply_text }])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return insertAndReturn(getKnex(), 'rating_replies', {
      rating_id,
      seller_id,
      reply_text,
      created_at: toDbTimestamp(new Date()),
    });
  }
}

module.exports = RatingModel;
