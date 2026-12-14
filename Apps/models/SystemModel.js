const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { toDbTimestamp, upsertRow } = require('../database/sqlUtils');

class SystemModel {
  static async getFlag(key) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('system_flags')
        .select('value')
        .eq('key', key)
        .maybeSingle();
      if (error) throw error;
      return data?.value ?? null;
    }
    const row = await getKnex()('system_flags').select('value').where({ key }).first();
    return row?.value ?? null;
  }

  static async setFlag(key, value) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('system_flags')
        .upsert({ key, value }, { onConflict: 'key' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return upsertRow(
      getKnex(),
      'system_flags',
      { key, value, updated_at: toDbTimestamp(new Date()) },
      'key'
    );
  }

  static async findRegionName(table, id) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from(table)
        .select('name')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data?.name || null;
    }
    const row = await getKnex()(table).select('name').where({ id: String(id) }).first();
    return row?.name || null;
  }
}

module.exports = SystemModel;
