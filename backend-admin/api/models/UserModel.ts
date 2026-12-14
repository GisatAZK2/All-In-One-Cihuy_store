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

const TABLE = 'users';

function normalizeUser(row) {
  if (!row) return null;
  return {
    ...row,
    verified: fromDbBoolean(row.verified),
  };
}

class UserModel {
  static async findById(id, columns = '*') {
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel).eq('id', id).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()(TABLE).select(columns).where({ id }).first();
    return normalizeUser(row);
  }

  static async findByEmail(email, columns = '*') {
    if (!email) return null;
    if (getProviderName() === 'supabase') {
      const sel = Array.isArray(columns) ? columns.join(', ') : columns;
      const { data, error } = await supabase.from(TABLE).select(sel).eq('email', email).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()(TABLE)
      .select(columns)
      .whereRaw('LOWER(email) = LOWER(?)', [email])
      .first();
    return normalizeUser(row);
  }

  static async findByGoogleId(googleId) {
    if (!googleId) return null;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('*').eq('google_id', googleId).maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const row = await getKnex()(TABLE).select('*').where({ google_id: googleId }).first();
    return normalizeUser(row);
  }

  static async create(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = {
      ...values,
      verified: values.verified !== undefined ? toDbBoolean(values.verified) : toDbBoolean(false),
      otp_expires_at: values.otp_expires_at ? toDbTimestamp(values.otp_expires_at) : null,
      created_at: toDbTimestamp(new Date()),
      updated_at: toDbTimestamp(new Date()),
    };
    const row = await insertAndReturn(getKnex(), TABLE, dbValues);
    return normalizeUser(row);
  }

  static async updateById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).update(values).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const dbValues = { ...values, updated_at: toDbTimestamp(new Date()) };
    if (dbValues.verified !== undefined) dbValues.verified = toDbBoolean(dbValues.verified);
    if (dbValues.otp_expires_at !== undefined) dbValues.otp_expires_at = toDbTimestamp(dbValues.otp_expires_at);
    const row = await updateAndReturn(getKnex(), TABLE, { id }, dbValues);
    return normalizeUser(row);
  }

  static async updateByEmail(email, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).update(values).eq('email', email).select().maybeSingle();
      if (error) throw error;
      return data;
    }
    const db = getKnex();
    const dbValues = { ...values, updated_at: toDbTimestamp(new Date()) };
    if (dbValues.verified !== undefined) dbValues.verified = toDbBoolean(dbValues.verified);
    if (dbValues.otp_expires_at !== undefined) dbValues.otp_expires_at = toDbTimestamp(dbValues.otp_expires_at);
    await db(TABLE).whereRaw('LOWER(email) = LOWER(?)', [email]).update(dbValues);
    const row = await db(TABLE).whereRaw('LOWER(email) = LOWER(?)', [email]).first();
    return normalizeUser(row);
  }

  static async updateByGoogleId(googleId, values) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from(TABLE).update(values).eq('google_id', googleId);
      if (error) throw error;
      return;
    }
    const dbValues = { ...values, updated_at: toDbTimestamp(new Date()) };
    if (dbValues.verified !== undefined) dbValues.verified = toDbBoolean(dbValues.verified);
    if (dbValues.otp_expires_at !== undefined) dbValues.otp_expires_at = toDbTimestamp(dbValues.otp_expires_at);
    await getKnex()(TABLE).where({ google_id: googleId }).update(dbValues);
  }

  static async findExpiredUnverified(beforeIso) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('email, otp_expires_at, avatar')
        .eq('verified', false)
        .lt('otp_expires_at', beforeIso);
      if (error) throw error;
      return data || [];
    }
    const rows = await getKnex()(TABLE)
      .select('email', 'otp_expires_at', 'avatar')
      .where('verified', toDbBoolean(false))
      .andWhere('otp_expires_at', '<', toDbTimestamp(beforeIso));
    return rows || [];
  }

  static async deleteExpiredUnverified(beforeIso) {
    if (getProviderName() === 'supabase') {
      const { error, count } = await supabase
        .from(TABLE)
        .delete({ count: 'exact' })
        .lt('otp_expires_at', beforeIso)
        .eq('verified', false);
      if (error) throw error;
      return count || 0;
    }
    return getKnex()(TABLE)
      .where('verified', toDbBoolean(false))
      .andWhere('otp_expires_at', '<', toDbTimestamp(beforeIso))
      .delete();
  }

  static async deleteCascade(userId) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('delete_user_cascade', { p_user_id: userId });
      if (error) throw error;
      return;
    }

    await runTransaction(async (tx) => {
      const chats = await tx('chats').select('id').where({ user_id: userId });
      const chatIds = chats.map((c) => c.id);
      if (chatIds.length) {
        await tx('messages').whereIn('chat_id', chatIds).delete();
        await tx('chats').whereIn('id', chatIds).delete();
      }

      const ratings = await tx('ratings').select('id').where({ user_id: userId });
      const ratingIds = ratings.map((r) => r.id);
      if (ratingIds.length) {
        await tx('rating_replies').whereIn('rating_id', ratingIds).delete();
        await tx('ratings').whereIn('id', ratingIds).delete();
      }

      const orders = await tx('orders').select('id').where({ user_id: userId });
      const orderIds = orders.map((o) => o.id);
      if (orderIds.length) {
        await tx('order_details_items').whereIn('order_id', orderIds).delete();
        await tx('order_item_details').whereIn('order_id', orderIds).delete();
        await tx('order_items').whereIn('order_id', orderIds).delete();
        await tx('orders').whereIn('id', orderIds).delete();
      }

      await tx('follows').where({ user_id: userId }).delete();
      await tx('carts').where({ user_id: userId }).delete();
      await tx('user_withdrawals').where({ user_id: userId }).delete();
      await tx('user_balance_transactions').where({ user_id: userId }).delete();
      await tx('user_balances').where({ user_id: userId }).delete();
      await tx(TABLE).where({ id: userId }).delete();
    });
  }

  static async cleanupUnverifiedByEmail(email) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.rpc('cleanup_unverified_user', { p_email: email });
      if (error) throw error;
      return;
    }

    await runTransaction(async (tx) => {
      const user = await tx(TABLE).whereRaw('LOWER(email) = LOWER(?)', [email]).first();
      const seller = await tx('sellers').whereRaw('LOWER(email) = LOWER(?)', [email]).first();

      if (seller) {
        await tx('seller_balances').where({ seller_id: seller.id }).delete();
        await tx('sellers').where({ id: seller.id }).delete();
      }
      if (user) {
        await tx('user_balances').where({ user_id: user.id }).delete();
        await tx('carts').where({ user_id: user.id }).delete();
        await tx(TABLE).where({ id: user.id }).delete();
      }
    });
  }
}

module.exports = UserModel;
