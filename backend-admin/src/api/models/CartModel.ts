const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, parseJson, toDbJson, toDbTimestamp } = require('../database/sqlUtils');

const TABLE = 'carts';

class CartModel {
  static async findByUserId(userId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('items')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return data ? { items: Array.isArray(data.items) ? data.items : parseJson(data.items, []) } : null;
    }
    const row = await getKnex()(TABLE).select('items').where({ user_id: userId }).first();
    if (!row) return null;
    return { items: parseJson(row.items, []) };
  }

  static async saveItems(userId, items, exists) {
    if (getProviderName() === 'supabase') {
      if (exists) {
        const { error } = await supabase.from(TABLE).update({ items }).eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(TABLE).insert([{ user_id: userId, items }]);
        if (error) throw error;
      }
      return;
    }

    const db = getKnex();
    const serialized = toDbJson(items);
    const now = toDbTimestamp(new Date());
    if (exists) {
      await db(TABLE).where({ user_id: userId }).update({ items: serialized, updated_at: now });
    } else {
      await insertAndReturn(db, TABLE, { user_id: userId, items: serialized, created_at: now, updated_at: now });
    }
  }
}

module.exports = CartModel;
