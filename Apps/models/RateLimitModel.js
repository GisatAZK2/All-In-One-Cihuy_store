const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const { insertAndReturn, toDbTimestamp } = require('../database/sqlUtils');

const TABLE = 'rate_limit_logs';

class RateLimitModel {
  static async countRecent({ ipAddress, endpoint, sinceIso }) {
    if (getProviderName() === 'supabase') {
      const { count, error } = await supabase
        .from(TABLE)
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sinceIso)
        .eq('ip_address', ipAddress)
        .eq('endpoint', endpoint);
      if (error) throw error;
      return count || 0;
    }

    const row = await getKnex()(TABLE)
      .where('ip_address', ipAddress)
      .andWhere('endpoint', endpoint)
      .andWhere('created_at', '>=', toDbTimestamp(sinceIso))
      .count('* as cnt')
      .first();
    return Number(row?.cnt || 0);
  }

  static async logHit({ ipAddress, endpoint, userAgent = null, email = null }) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase.from(TABLE).insert({
        created_at: new Date().toISOString(),
        ip_address: ipAddress,
        endpoint,
        user_agent: userAgent,
        email,
      });
      if (error) throw error;
      return;
    }

    await insertAndReturn(getKnex(), TABLE, {
      created_at: toDbTimestamp(new Date()),
      ip_address: ipAddress,
      endpoint,
      user_agent: userAgent,
      email,
    });
  }
}

module.exports = RateLimitModel;
