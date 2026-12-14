const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { generateUuid, toDbTimestamp } = require('../database/sqlUtils');

const TABLE = 'follows';

class FollowModel {
  static async listAllSellerIds() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('seller_id');
      if (error) throw error;
      return data || [];
    }
    return getKnex()(TABLE).select('seller_id');
  }

  static async findSellerIdsByUser(userId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('seller_id').eq('user_id', userId);
      if (error) throw error;
      return (data || []).map((f) => f.seller_id);
    }
    const rows = await getKnex()(TABLE).select('seller_id').where({ user_id: userId });
    return rows.map((f) => f.seller_id);
  }

  static async countBySeller(sellerId) {
    if (getProviderName() === 'supabase') {
      const { count, error } = await supabase
        .from(TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', sellerId);
      if (error) throw error;
      return count || 0;
    }
    const row = await getKnex()(TABLE).where({ seller_id: sellerId }).count('* as cnt').first();
    return Number(row?.cnt || 0);
  }

  static async countByUser(userId) {
    if (getProviderName() === 'supabase') {
      const { count, error } = await supabase
        .from(TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);
      if (error) throw error;
      return count || 0;
    }
    const row = await getKnex()(TABLE).where({ user_id: userId }).count('* as cnt').first();
    return Number(row?.cnt || 0);
  }

  static async isFollowing(userId, sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('id')
        .eq('user_id', userId)
        .eq('seller_id', sellerId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    }
    const row = await getKnex()(TABLE).select('id').where({ user_id: userId, seller_id: sellerId }).first();
    return Boolean(row);
  }

  static async findFollowingSellers(userId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('seller_id, sellers (id, store_name, store_image_url, created_at)')
        .eq('user_id', userId);
      if (error) throw error;
      return (data || []).map((f) => f.sellers).filter(Boolean);
    }
    return getKnex()(TABLE)
      .join('sellers', 'follows.seller_id', 'sellers.id')
      .where('follows.user_id', userId)
      .select('sellers.id', 'sellers.store_name', 'sellers.store_image_url', 'sellers.created_at');
  }

  static async findFollowersBySeller(sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('user_id, users (id, username, email, avatar, created_at)')
        .eq('seller_id', sellerId);
      if (error) throw error;
      return (data || []).map((f) => f.users).filter(Boolean);
    }
    return getKnex()(TABLE)
      .join('users', 'follows.user_id', 'users.id')
      .where('follows.seller_id', sellerId)
      .select('users.id', 'users.username', 'users.email', 'users.avatar', 'users.created_at');
  }

  static async follow(userId, sellerId) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase
        .from(TABLE)
        .upsert([{ user_id: userId, seller_id: sellerId }], { onConflict: 'user_id,seller_id' });
      if (error) throw error;
      return;
    }
    const db = getKnex();
    const existing = await db(TABLE).where({ user_id: userId, seller_id: sellerId }).first();
    if (!existing) {
      await db(TABLE).insert({
        id: generateUuid(),
        user_id: userId,
        seller_id: sellerId,
        created_at: toDbTimestamp(new Date()),
      });
    }
  }

  static async unfollow(userId, sellerId) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase
        .from(TABLE)
        .delete()
        .eq('user_id', userId)
        .eq('seller_id', sellerId);
      if (error) throw error;
      return;
    }
    await getKnex()(TABLE).where({ user_id: userId, seller_id: sellerId }).delete();
  }
}

module.exports = FollowModel;
