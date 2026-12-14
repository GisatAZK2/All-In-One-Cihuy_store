const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, toDbTimestamp } = require('../database/sqlUtils');

const TABLE = 'categories';
const DETAIL_COLUMNS = ['id', 'name', 'description', 'image_url'];

class CategoryModel {
  static async create({ id = null, name, description = null, image_url = null }) {
    const payload = {
      ...(id ? { id } : {}),
      name,
      description,
      image_url,
    };

    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .insert([payload])
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    return insertAndReturn(getKnex(), TABLE, {
      ...payload,
      created_at: toDbTimestamp(new Date()),
      updated_at: toDbTimestamp(new Date()),
    });
  }

  static async findAll() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from(TABLE).select('*');
      if (error) throw error;
      return data || [];
    }
    return getKnex()(TABLE).select('*').orderBy('name', 'asc');
  }

  static async findById(id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select(DETAIL_COLUMNS.join(', '))
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    const row = await getKnex()(TABLE).select(DETAIL_COLUMNS).where({ id }).first();
    return row || null;
  }

  static async findByNameKeywords(keywords = []) {
    if (!keywords.length) return [];
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .select('id, name')
        .or(keywords.map((k) => `name.ilike.%${k}%`).join(','));
      if (error) throw error;
      return data || [];
    }
    return getKnex()(TABLE)
      .select('id, name')
      .where((qb) => {
        keywords.forEach((kw, idx) => {
          const method = idx === 0 ? 'whereRaw' : 'orWhereRaw';
          qb[method]('LOWER(name) LIKE LOWER(?)', [`%${kw}%`]);
        });
      });
  }

  static async updateById(id, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(TABLE)
        .update(values)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = getKnex();
    await db(TABLE).where({ id }).update({ ...values, updated_at: toDbTimestamp(new Date()) });
    return db(TABLE).where({ id }).first();
  }

  static async deleteById(id) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from(TABLE).delete().eq('id', id);
      if (error) throw error;
      return;
    }
    await getKnex()(TABLE).where({ id }).delete();
  }
}

module.exports = CategoryModel;
