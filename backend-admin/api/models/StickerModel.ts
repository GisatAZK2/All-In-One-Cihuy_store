const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, updateAndReturn } = require('../database/sqlUtils');

const TABLE = 'stickers';

function normalizeSticker(row) {
  if (!row) return null;
  const label = row.sticker_name || row.name || '';
  return {
    ...row,
    name: row.name || label,
    sticker_name: label,
  };
}

class StickerModel {
  static async findAll() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('*');
      if (error) throw error;
      return (data || []).map(normalizeSticker);
    }
    const rows = await getKnex()(TABLE).select('*');
    return rows.map(normalizeSticker);
  }

  static async findById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return normalizeSticker(data);
    }
    const row = await getKnex()(TABLE).select('*').where({ id }).first();
    return normalizeSticker(row);
  }

  static async findByIds(ids = []) {
    if (!ids.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('id, name, image_url').in('id', ids);
      if (error) throw error;
      return data || [];
    }
    return getKnex()(TABLE).select('id, name, image_url').whereIn('id', ids);
  }

  static async create({ name, image_url }) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .insert([{ name, image_url }])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return insertAndReturn(getKnex(), TABLE, { name, image_url });
  }

  static async updateById(id, { name, image_url }) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .update({ name, image_url })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return updateAndReturn(getKnex(), TABLE, { id }, { name, image_url });
  }

  static async deleteById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .delete()
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = getKnex();
    const row = await db(TABLE).where({ id }).first();
    if (!row) return null;
    await db(TABLE).where({ id }).delete();
    return row;
  }
}

module.exports = StickerModel;
