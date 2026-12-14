const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  insertAndReturn,
  parseJson,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
  upsertRow,
} = require('../database/sqlUtils');
const { signCryptoPayload } = require('../services/paymentService');

function normalizeTx(row) {
  if (!row) return null;
  return {
    ...row,
    amount: Number(row.amount),
    metadata: parseJson(row.metadata, row.metadata || {}),
  };
}

function normalizeWithdrawal(row) {
  if (!row) return null;
  return {
    ...row,
    amount: Number(row.amount),
    metadata: parseJson(row.metadata, row.metadata || {}),
  };
}

class FinanceModel {
  // ===== USER WALLET =====
  static async getUserBalance(userId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('user_balances')
        .select('balance, withdrawable_balance, user_pin_hash, user_pin_plain, bank_code, account_holder_name, account_number, updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        return {
          balance: 0,
          withdrawable_balance: 0,
          user_pin_hash: null,
          user_pin_plain: null,
          bank_code: null,
          account_holder_name: null,
          account_number: null,
          updated_at: null,
          exists: false,
        };
      }
      return {
        ...data,
        balance: Number(data.balance ?? 0),
        withdrawable_balance: Number(data.withdrawable_balance ?? data.balance ?? 0),
        exists: true,
      };
    }

    const data = await getKnex()('user_balances').where({ user_id: userId }).first();
    if (!data) {
      return {
        balance: 0,
        withdrawable_balance: 0,
        user_pin_hash: null,
        user_pin_plain: null,
        bank_code: null,
        account_holder_name: null,
        account_number: null,
        updated_at: null,
        exists: false,
      };
    }
    return {
      ...data,
      balance: Number(data.balance ?? 0),
      withdrawable_balance: Number(data.withdrawable_balance ?? data.balance ?? 0),
      exists: true,
    };
  }

  static async upsertUserBalance(userId, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('user_balances')
        .upsert({ user_id: userId, ...values }, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return upsertRow(
      getKnex(),
      'user_balances',
      { user_id: userId, ...values, updated_at: toDbTimestamp(new Date()) },
      'user_id'
    );
  }

  static async updateUserBalance(userId, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('user_balances')
        .update(values)
        .eq('user_id', userId)
        .select()
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    return updateAndReturn(
      getKnex(),
      'user_balances',
      { user_id: userId },
      { ...values, updated_at: toDbTimestamp(new Date()) }
    );
  }

  static async recordUserTransaction({ userId, amount, type, orderId = null, metadata = {}, signature = null }) {
    const tsIso = new Date().toISOString();
    const finalSig = signature || signCryptoPayload({ userId, amount, type, orderId, metadata, timestamp: tsIso });
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('user_balance_transactions')
        .insert([
          {
            user_id: userId,
            amount,
            type,
            order_id: orderId,
            timestamp: tsIso,
            signature: finalSig,
            metadata,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'user_balance_transactions', {
      user_id: userId,
      amount,
      type,
      order_id: orderId,
      timestamp: toDbTimestamp(tsIso),
      signature: finalSig,
      metadata: toDbJson(metadata),
      created_at: toDbTimestamp(new Date()),
    });
    return normalizeTx(row);
  }

  static async mintUserBalance(userId: any, amount: any, opts: Record<string, any> = {}) {
    if (Number(amount) <= 0) throw new Error('Amount harus > 0');
    const current = await this.getUserBalance(userId);
    const newBalance = Number(current.balance) + Number(amount);
    const newWithdrawable = Number(current.withdrawable_balance) + Number(amount);
    await this.upsertUserBalance(userId, { balance: newBalance, withdrawable_balance: newWithdrawable });
    await this.recordUserTransaction({
      userId,
      amount,
      type: 'credit',
      orderId: opts.orderId || null,
      metadata: opts.metadata || {},
    });
    return newBalance;
  }

  static async withdrawUserBalance(userId: any, amount: any, opts: Record<string, any> = {}) {
    if (Number(amount) <= 0) throw new Error('Amount harus > 0');
    const current = await this.getUserBalance(userId);
    if (Number(current.balance) < Number(amount)) {
      throw new Error('Insufficient funds');
    }
    const newBalance = Number(current.balance) - Number(amount);
    const newWithdrawable = Math.max(0, Number(current.withdrawable_balance) - Number(amount));
    await this.upsertUserBalance(userId, { balance: newBalance, withdrawable_balance: newWithdrawable });
    await this.recordUserTransaction({
      userId,
      amount,
      type: 'debit',
      orderId: opts.orderId || null,
      metadata: opts.metadata || {},
    });
    return newBalance;
  }

  static async createUserWithdrawal(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('user_withdrawals').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'user_withdrawals', {
      ...values,
      metadata: toDbJson(values.metadata || {}),
      created_at: toDbTimestamp(values.created_at || new Date()),
    });
    return normalizeWithdrawal(row);
  }

  static async listUserWithdrawals(userId, { limit = 20, offset = 0, status = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('user_withdrawals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(Number(offset), Number(offset) + Number(limit) - 1);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('user_withdrawals').where({ user_id: userId }).orderBy('created_at', 'desc');
    if (status) qb = qb.where({ status });
    const rows = await qb.limit(Number(limit)).offset(Number(offset));
    return rows.map(normalizeWithdrawal);
  }

  static async listUserTransactions(userId, { limit = null, offset = 0, type = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('user_balance_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false });
      if (type) q = q.eq('type', type);
      if (limit != null) q = q.range(Number(offset), Number(offset) + Number(limit) - 1);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('user_balance_transactions').where({ user_id: userId }).orderBy('timestamp', 'desc');
    if (type) qb = qb.where({ type });
    if (limit != null) qb = qb.limit(Number(limit)).offset(Number(offset));
    const rows = await qb;
    return rows.map(normalizeTx);
  }

  // ===== SELLER WALLET =====
  static async getSellerBalance(sellerId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balances')
        .select('balance, withdrawable_balance, seller_pin_hash, seller_pin_plain, bank_code, account_holder_name, account_number')
        .eq('seller_id', sellerId)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        return {
          balance: 0,
          withdrawable_balance: 0,
          seller_pin_hash: null,
          seller_pin_plain: null,
          bank_code: null,
          account_holder_name: null,
          account_number: null,
          exists: false,
        };
      }
      return {
        ...data,
        balance: Number(data.balance ?? 0),
        withdrawable_balance: Number(data.withdrawable_balance ?? 0),
        exists: true,
      };
    }

    const data = await getKnex()('seller_balances').where({ seller_id: sellerId }).first();
    if (!data) {
      return {
        balance: 0,
        withdrawable_balance: 0,
        seller_pin_hash: null,
        seller_pin_plain: null,
        bank_code: null,
        account_holder_name: null,
        account_number: null,
        exists: false,
      };
    }
    return {
      ...data,
      balance: Number(data.balance ?? 0),
      withdrawable_balance: Number(data.withdrawable_balance ?? 0),
      exists: true,
    };
  }

  static async upsertSellerBalance(sellerId, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balances')
        .upsert({ seller_id: sellerId, ...values }, { onConflict: 'seller_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    return upsertRow(
      getKnex(),
      'seller_balances',
      { seller_id: sellerId, ...values, updated_at: toDbTimestamp(new Date()) },
      'seller_id'
    );
  }

  static async updateSellerBalance(sellerId, values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balances')
        .update(values)
        .eq('seller_id', sellerId)
        .select()
        .maybeSingle();
      if (error) throw error;
      return data;
    }
    return updateAndReturn(
      getKnex(),
      'seller_balances',
      { seller_id: sellerId },
      { ...values, updated_at: toDbTimestamp(new Date()) }
    );
  }

  static async recordSellerTransaction({ sellerId, amount, type, orderId = null, metadata = {}, signature = null }) {
    const tsIso = new Date().toISOString();
    const finalSig = signature || signCryptoPayload({ sellerId, amount, type, orderId, metadata, timestamp: tsIso });
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('seller_balance_transactions')
        .insert([
          {
            seller_id: sellerId,
            amount,
            type,
            order_id: orderId,
            timestamp: tsIso,
            signature: finalSig,
            metadata,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'seller_balance_transactions', {
      seller_id: sellerId,
      amount,
      type,
      order_id: orderId,
      timestamp: toDbTimestamp(tsIso),
      signature: finalSig,
      metadata: toDbJson(metadata),
      created_at: toDbTimestamp(new Date()),
    });
    return normalizeTx(row);
  }

  static async mintSellerBalance(sellerId: any, amount: any, opts: Record<string, any> = {}) {
    if (Number(amount) <= 0) throw new Error('Amount harus > 0');
    const current = await this.getSellerBalance(sellerId);
    const newBalance = Number(current.balance) + Number(amount);
    await this.upsertSellerBalance(sellerId, { balance: newBalance });
    await this.recordSellerTransaction({
      sellerId,
      amount,
      type: 'credit',
      orderId: opts.orderId || null,
      metadata: opts.metadata || {},
    });
    return newBalance;
  }

  static async withdrawSellerBalance(sellerId: any, amount: any, opts: Record<string, any> = {}) {
    if (Number(amount) <= 0) throw new Error('Amount harus > 0');
    const current = await this.getSellerBalance(sellerId);
    if (Number(current.balance) < Number(amount)) {
      throw new Error('Insufficient funds');
    }
    const newBalance = Number(current.balance) - Number(amount);
    const payload: Record<string, any> = { balance: newBalance };
    if (opts.deductWithdrawable) {
      payload.withdrawable_balance = Math.max(0, Number(current.withdrawable_balance) - Number(amount));
    }
    await this.upsertSellerBalance(sellerId, payload);
    await this.recordSellerTransaction({
      sellerId,
      amount,
      type: 'debit',
      orderId: opts.orderId || null,
      metadata: opts.metadata || {},
    });
    return newBalance;
  }

  static async createSellerWithdrawal(values) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('seller_withdrawals').insert([values]).select().single();
      if (error) throw error;
      return data;
    }
    const row = await insertAndReturn(getKnex(), 'seller_withdrawals', {
      ...values,
      metadata: toDbJson(values.metadata || {}),
      created_at: toDbTimestamp(values.created_at || new Date()),
    });
    return normalizeWithdrawal(row);
  }

  static async listSellerWithdrawals(sellerId, { limit = 20, offset = 0, status = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('seller_withdrawals')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false })
        .range(Number(offset), Number(offset) + Number(limit) - 1);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('seller_withdrawals').where({ seller_id: sellerId }).orderBy('created_at', 'desc');
    if (status) qb = qb.where({ status });
    const rows = await qb.limit(Number(limit)).offset(Number(offset));
    return rows.map(normalizeWithdrawal);
  }

  static async listSellerTransactions(sellerId, { limit = null, offset = 0, type = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('seller_balance_transactions')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false });
      if (type) q = q.eq('type', type);
      if (limit != null) q = q.range(Number(offset), Number(offset) + Number(limit) - 1);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let qb = getKnex()('seller_balance_transactions').where({ seller_id: sellerId }).orderBy('created_at', 'desc');
    if (type) qb = qb.where({ type });
    if (limit != null) qb = qb.limit(Number(limit)).offset(Number(offset));
    const rows = await qb;
    return rows.map(normalizeTx);
  }

  static async findWithdrawalByExternalId(externalId) {
    if (getProviderName() === 'supabase') {
      const { data: sw } = await supabase.from('seller_withdrawals').select('*').eq('external_id', externalId).maybeSingle();
      if (sw) return { table: 'seller_withdrawals', record: sw };
      const { data: uw } = await supabase.from('user_withdrawals').select('*').eq('external_id', externalId).maybeSingle();
      if (uw) return { table: 'user_withdrawals', record: uw };
      return null;
    }
    const db = getKnex();
    const sw = await db('seller_withdrawals').where({ external_id: externalId }).first();
    if (sw) return { table: 'seller_withdrawals', record: normalizeWithdrawal(sw) };
    const uw = await db('user_withdrawals').where({ external_id: externalId }).first();
    if (uw) return { table: 'user_withdrawals', record: normalizeWithdrawal(uw) };
    return null;
  }

  static async updateWithdrawalById(table, id, values) {
    if (getProviderName() === 'supabase') {
      await supabase.from(table).update(values).eq('id', id);
      return;
    }
    const dbValues = { ...values };
    if (dbValues.metadata !== undefined) dbValues.metadata = toDbJson(dbValues.metadata);
    await getKnex()(table).where({ id }).update(dbValues);
  }
}

module.exports = FinanceModel;
