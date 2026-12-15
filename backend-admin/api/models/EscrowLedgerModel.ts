const crypto = require('crypto');
const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  generateUuid,
  insertAndReturn,
  insertManyAndReturn,
  parseJson,
  runTransaction,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');
const FinanceModel = require('./FinanceModel');

function normalizeEscrow(row) {
  if (!row) return null;
  return {
    ...row,
    gross_amount: Number(row.gross_amount ?? 0),
    platform_fee: Number(row.platform_fee ?? 0),
    net_seller_amount: Number(row.net_seller_amount ?? 0),
    metadata: parseJson(row.metadata, row.metadata || {}),
  };
}

class EscrowLedgerModel {
  static async getCommissionRate(categoryId = null) {
    if (getProviderName() === 'supabase') {
      if (categoryId) {
        const { data: specific } = await supabase
          .from('platform_commission_rules')
          .select('*')
          .eq('category_id', categoryId)
          .eq('is_active', true)
          .maybeSingle();
        if (specific) return Number(specific.fee_percentage ?? 2.5);
      }
      const { data: fallback } = await supabase
        .from('platform_commission_rules')
        .select('*')
        .is('category_id', null)
        .eq('is_active', true)
        .maybeSingle();
      return Number(fallback?.fee_percentage ?? 2.5);
    }

    const db = getKnex();
    if (categoryId) {
      const specific = await db('platform_commission_rules')
        .where({ category_id: categoryId, is_active: true })
        .first();
      if (specific) return Number(specific.fee_percentage ?? 2.5);
    }
    const fallback = await db('platform_commission_rules')
      .whereNull('category_id')
      .andWhere({ is_active: true })
      .first();
    return Number(fallback?.fee_percentage ?? 2.5);
  }

  static async listCommissionRules() {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('platform_commission_rules')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('platform_commission_rules').orderBy('created_at', 'asc');
  }

  static async upsertCommissionRule({ id, category_id = null, name, fee_percentage, flat_fee = 0, is_active = true }) {
    const payload = {
      id: id || generateUuid(),
      category_id: category_id || null,
      name,
      fee_percentage: Number(fee_percentage),
      flat_fee: Number(flat_fee || 0),
      is_active: Boolean(is_active),
    };
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('platform_commission_rules')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const db = getKnex();
    const existing = await db('platform_commission_rules').where({ id: payload.id }).first();
    if (existing) {
      return updateAndReturn(db, 'platform_commission_rules', { id: payload.id }, {
        ...payload,
        updated_at: toDbTimestamp(new Date()),
      });
    }
    return insertAndReturn(db, 'platform_commission_rules', payload);
  }

  /**
   * Records a balanced double-entry journal (sum(debit) === sum(credit)).
   */
  static async recordJournal(entries, tx = null) {
    if (!Array.isArray(entries) || entries.length < 2) {
      throw new Error('Double-entry journal requires at least 2 legs.');
    }

    const totalDebit = entries
      .filter((e) => e.entry_type === 'debit')
      .reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const totalCredit = entries
      .filter((e) => e.entry_type === 'credit')
      .reduce((acc, e) => acc + Number(e.amount || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(`Unbalanced ledger journal: debit=${totalDebit}, credit=${totalCredit}`);
    }

    const journalId = generateUuid();
    const prepared = entries.map((entry) => ({
      id: generateUuid(),
      journal_id: journalId,
      account_type: entry.account_type,
      owner_id: String(entry.owner_id),
      order_id: entry.order_id || null,
      entry_type: entry.entry_type,
      amount: Number(entry.amount),
      balance_after: entry.balance_after != null ? Number(entry.balance_after) : null,
      description: entry.description || '',
      idempotency_key: entry.idempotency_key || null,
      metadata: getProviderName() === 'supabase' ? (entry.metadata || {}) : toDbJson(entry.metadata || {}),
      created_at: getProviderName() === 'supabase' ? new Date().toISOString() : toDbTimestamp(new Date()),
    }));

    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase.from('ledger_entries').insert(prepared).select();
      if (error) throw error;
      return { journal_id: journalId, entries: data || prepared };
    }

    const db = tx || getKnex();
    const inserted = await insertManyAndReturn(db, 'ledger_entries', prepared);
    return { journal_id: journalId, entries: inserted };
  }

  static async findEscrowByOrderId(orderId, tx = null) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('escrow_holds')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();
      if (error) throw error;
      return normalizeEscrow(data);
    }
    const db = tx || getKnex();
    return normalizeEscrow(await db('escrow_holds').where({ order_id: orderId }).first());
  }

  static async listEscrows({ sellerId = null, status = null, limit = 50, offset = 0 } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('escrow_holds')
        .select('*')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      if (sellerId) q = q.eq('seller_id', sellerId);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map(normalizeEscrow);
    }
    let qb = getKnex()('escrow_holds').orderBy('created_at', 'desc').limit(limit).offset(offset);
    if (sellerId) qb = qb.where({ seller_id: sellerId });
    if (status) qb = qb.where({ status });
    return (await qb).map(normalizeEscrow);
  }

  static async createEscrowHoldForOrder({ orderId, buyerId, sellerId, grossAmount, paymentMethod = 'digital', paymentChannel = null, categoryId = null }) {
    const resolvedMethod = paymentMethod || paymentChannel || 'digital';
    const gross = Number(grossAmount || 0);
    if (gross <= 0 || !orderId || !buyerId || !sellerId) return null;

    const existing = await this.findEscrowByOrderId(orderId);
    if (existing) return existing;

    const feePct = await this.getCommissionRate(categoryId);
    const platformFee = Math.round((gross * feePct) / 100);
    const netSeller = Math.max(0, gross - platformFee);
    const idempotencyKey = `escrow-hold-${orderId}`;

    const escrowPayload = {
      id: generateUuid(),
      order_id: orderId,
      buyer_id: buyerId,
      seller_id: sellerId,
      gross_amount: gross,
      platform_fee: platformFee,
      net_seller_amount: netSeller,
      status: 'held',
      idempotency_key: idempotencyKey,
      metadata:
        getProviderName() === 'supabase'
          ? { payment_method: resolvedMethod, fee_percentage: feePct }
          : toDbJson({ payment_method: resolvedMethod, fee_percentage: feePct }),
    };

    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('escrow_holds')
        .upsert(escrowPayload, { onConflict: 'order_id' })
        .select()
        .single();
      if (error) throw error;

      await this.recordJournal([
        {
          account_type: resolvedMethod === 'balance' ? 'buyer_wallet' : 'payment_gateway',
          owner_id: buyerId,
          order_id: orderId,
          entry_type: 'debit',
          amount: gross,
          description: `Dana escrow ditahan untuk order ${orderId}`,
          idempotency_key: `${idempotencyKey}-debit`,
        },
        {
          account_type: 'escrow_pool',
          owner_id: sellerId,
          order_id: orderId,
          entry_type: 'credit',
          amount: gross,
          description: `Escrow masuk dari order ${orderId}`,
          idempotency_key: `${idempotencyKey}-credit`,
        },
      ]);

      return normalizeEscrow(data);
    }

    return runTransaction(async (tx) => {
      const row = await insertAndReturn(tx, 'escrow_holds', {
        ...escrowPayload,
        created_at: toDbTimestamp(new Date()),
        updated_at: toDbTimestamp(new Date()),
      });
      await this.recordJournal(
        [
          {
            account_type: paymentMethod === 'balance' ? 'buyer_wallet' : 'payment_gateway',
            owner_id: buyerId,
            order_id: orderId,
            entry_type: 'debit',
            amount: gross,
            description: `Dana escrow ditahan untuk order ${orderId}`,
            idempotency_key: `${idempotencyKey}-debit`,
          },
          {
            account_type: 'escrow_pool',
            owner_id: sellerId,
            order_id: orderId,
            entry_type: 'credit',
            amount: gross,
            description: `Escrow masuk dari order ${orderId}`,
            idempotency_key: `${idempotencyKey}-credit`,
          },
        ],
        tx
      );
      return normalizeEscrow(row);
    });
  }

  static async freezeEscrowForDispute(orderId, reason = 'Dispute diajukan oleh pembeli') {
    const escrow = await this.findEscrowByOrderId(orderId);
    if (!escrow) return null;
    if (['released', 'refunded'].includes(escrow.status)) {
      throw new Error('Escrow sudah diselesaikan sebelumnya.');
    }

    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('escrow_holds')
        .update({ status: 'frozen', frozen_reason: reason, updated_at: new Date().toISOString() })
        .eq('id', escrow.id)
        .select()
        .single();
      if (error) throw error;
      return normalizeEscrow(data);
    }

    return normalizeEscrow(
      await updateAndReturn(getKnex(), 'escrow_holds', { id: escrow.id }, {
        status: 'frozen',
        frozen_reason: reason,
        updated_at: toDbTimestamp(new Date()),
      })
    );
  }

  static async releaseEscrowToSeller(orderId, { forceReleaseFromFrozen = false } = {}) {
    const escrow = await this.findEscrowByOrderId(orderId);
    if (!escrow) return { skipped: true, reason: 'no_escrow' };
    if (escrow.status === 'released') return { alreadyReleased: true, escrow };
    if (escrow.status === 'refunded') throw new Error('Escrow sudah di-refund ke buyer.');
    if (escrow.status === 'frozen' && !forceReleaseFromFrozen) {
      throw new Error('Dana escrow sedang dibekukan karena komplain/dispute aktif.');
    }

    const gross = Number(escrow.gross_amount);
    const fee = Number(escrow.platform_fee);
    const netSeller = Number(escrow.net_seller_amount);
    const nowIso = new Date().toISOString();

    if (getProviderName() === 'supabase') {
      const { data: claimed, error: claimErr } = await supabase
        .from('escrow_holds')
        .update({ status: 'released', released_at: nowIso, updated_at: nowIso })
        .eq('id', escrow.id)
        .in('status', forceReleaseFromFrozen ? ['held', 'frozen'] : ['held'])
        .select()
        .maybeSingle();
      if (claimErr) throw claimErr;
      if (!claimed) return { alreadyReleased: true, escrow };

      const currentSellerBal = await FinanceModel.getSellerBalance(escrow.seller_id);
      const newBalance = Number(currentSellerBal.balance) + netSeller;
      const newWithdrawable = Number(currentSellerBal.withdrawable_balance) + netSeller;
      await FinanceModel.upsertSellerBalance(escrow.seller_id, {
        balance: newBalance,
        withdrawable_balance: newWithdrawable,
      });

      await FinanceModel.recordSellerTransaction({
        sellerId: escrow.seller_id,
        amount: netSeller,
        type: 'escrow_release',
        orderId,
        metadata: { gross_amount: gross, platform_fee: fee, net_seller_amount: netSeller },
      });

      const legs: any[] = [
        {
          account_type: 'escrow_pool',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'debit',
          amount: gross,
          description: `Pencairan escrow order ${orderId}`,
        },
        {
          account_type: 'seller_withdrawable',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: netSeller,
          balance_after: newWithdrawable,
          description: `Pendapatan bersih seller dari order ${orderId}`,
        },
      ];
      if (fee > 0) {
        legs.push({
          account_type: 'platform_revenue',
          owner_id: 'platform',
          order_id: orderId,
          entry_type: 'credit',
          amount: fee,
          description: `Komisi platform order ${orderId}`,
        });
      }
      await this.recordJournal(legs);
      return { released: true, escrow: normalizeEscrow(claimed) };
    }

    return runTransaction(async (tx) => {
      const updatedCount = await tx('escrow_holds')
        .where({ id: escrow.id })
        .whereIn('status', forceReleaseFromFrozen ? ['held', 'frozen'] : ['held'])
        .update({
          status: 'released',
          released_at: toDbTimestamp(new Date()),
          updated_at: toDbTimestamp(new Date()),
        });
      if (!updatedCount) return { alreadyReleased: true, escrow };

      let balRow = await tx('seller_balances').where({ seller_id: escrow.seller_id }).first();
      if (!balRow) {
        await insertAndReturn(tx, 'seller_balances', {
          seller_id: escrow.seller_id,
          balance: 0,
          withdrawable_balance: 0,
          updated_at: toDbTimestamp(new Date()),
        });
        balRow = { balance: 0, withdrawable_balance: 0 };
      }
      const newBalance = Number(balRow.balance || 0) + netSeller;
      const newWithdrawable = Number(balRow.withdrawable_balance || 0) + netSeller;
      await tx('seller_balances')
        .where({ seller_id: escrow.seller_id })
        .update({
          balance: newBalance,
          withdrawable_balance: newWithdrawable,
          updated_at: toDbTimestamp(new Date()),
        });

      await insertAndReturn(tx, 'seller_balance_transactions', {
        seller_id: escrow.seller_id,
        amount: netSeller,
        type: 'escrow_release',
        order_id: orderId,
        timestamp: toDbTimestamp(new Date()),
        metadata: toDbJson({ gross_amount: gross, platform_fee: fee, net_seller_amount: netSeller }),
      });

      const legs: any[] = [
        {
          account_type: 'escrow_pool',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'debit',
          amount: gross,
          description: `Pencairan escrow order ${orderId}`,
        },
        {
          account_type: 'seller_withdrawable',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: netSeller,
          balance_after: newWithdrawable,
          description: `Pendapatan bersih seller dari order ${orderId}`,
        },
      ];
      if (fee > 0) {
        legs.push({
          account_type: 'platform_revenue',
          owner_id: 'platform',
          order_id: orderId,
          entry_type: 'credit',
          amount: fee,
          description: `Komisi platform order ${orderId}`,
        });
      }
      await this.recordJournal(legs, tx);
      const latest = await this.findEscrowByOrderId(orderId, tx);
      return { released: true, escrow: latest };
    });
  }

  static async refundEscrowToBuyer(orderId, refundAmount = null) {
    const escrow = await this.findEscrowByOrderId(orderId);
    if (!escrow) return { skipped: true, reason: 'no_escrow' };
    if (['released', 'refunded', 'partial_refunded'].includes(escrow.status)) {
      throw new Error('Escrow sudah diselesaikan.');
    }

    const gross = Number(escrow.gross_amount);
    const refund = refundAmount == null ? gross : Math.min(gross, Math.max(0, Number(refundAmount)));
    const isPartial = refund > 0 && refund < gross;
    const remainderSeller = Math.max(0, gross - refund);
    const status = isPartial ? 'partial_refunded' : 'refunded';
    const nowIso = new Date().toISOString();

    if (getProviderName() === 'supabase') {
      const { data: claimed, error: claimErr } = await supabase
        .from('escrow_holds')
        .update({ status, refunded_at: nowIso, updated_at: nowIso })
        .eq('id', escrow.id)
        .in('status', ['held', 'frozen'])
        .select()
        .maybeSingle();
      if (claimErr) throw claimErr;
      if (!claimed) throw new Error('Escrow gagal diklaim untuk refund.');

      if (refund > 0) {
        await FinanceModel.mintUserBalance(escrow.buyer_id, refund, {
          orderId,
          metadata: { source: 'escrow_dispute_refund', status },
        });
      }
      if (remainderSeller > 0) {
        const curSeller = await FinanceModel.getSellerBalance(escrow.seller_id);
        await FinanceModel.upsertSellerBalance(escrow.seller_id, {
          balance: Number(curSeller.balance) + remainderSeller,
          withdrawable_balance: Number(curSeller.withdrawable_balance) + remainderSeller,
        });
        await FinanceModel.recordSellerTransaction({
          sellerId: escrow.seller_id,
          amount: remainderSeller,
          type: 'escrow_partial_release',
          orderId,
          metadata: { refund_to_buyer: refund, seller_remainder: remainderSeller },
        });
      }

      const legs: any[] = [
        {
          account_type: 'escrow_pool',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'debit',
          amount: gross,
          description: `Penyelesaian dispute escrow order ${orderId}`,
        },
      ];
      if (refund > 0) {
        legs.push({
          account_type: 'buyer_wallet',
          owner_id: escrow.buyer_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: refund,
          description: `Refund dispute order ${orderId}`,
        });
      }
      if (remainderSeller > 0) {
        legs.push({
          account_type: 'seller_withdrawable',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: remainderSeller,
          description: `Sisa escrow setelah partial refund order ${orderId}`,
        });
      }
      await this.recordJournal(legs);
      return { refunded: true, refundAmount: refund, remainderSeller, escrow: normalizeEscrow(claimed) };
    }

    return runTransaction(async (tx) => {
      const updated = await tx('escrow_holds')
        .where({ id: escrow.id })
        .whereIn('status', ['held', 'frozen'])
        .update({
          status,
          refunded_at: toDbTimestamp(new Date()),
          updated_at: toDbTimestamp(new Date()),
        });
      if (!updated) throw new Error('Escrow gagal diklaim untuk refund.');

      if (refund > 0) {
        let uBal = await tx('user_balances').where({ user_id: escrow.buyer_id }).first();
        if (!uBal) {
          await insertAndReturn(tx, 'user_balances', {
            user_id: escrow.buyer_id,
            balance: 0,
            withdrawable_balance: 0,
            updated_at: toDbTimestamp(new Date()),
          });
          uBal = { balance: 0, withdrawable_balance: 0 };
        }
        await tx('user_balances')
          .where({ user_id: escrow.buyer_id })
          .update({
            balance: Number(uBal.balance || 0) + refund,
            withdrawable_balance: Number(uBal.withdrawable_balance || 0) + refund,
            updated_at: toDbTimestamp(new Date()),
          });
        await insertAndReturn(tx, 'user_balance_transactions', {
          user_id: escrow.buyer_id,
          amount: refund,
          type: 'credit',
          order_id: orderId,
          timestamp: toDbTimestamp(new Date()),
          metadata: toDbJson({ source: 'escrow_dispute_refund', status }),
        });
      }

      if (remainderSeller > 0) {
        let sBal = await tx('seller_balances').where({ seller_id: escrow.seller_id }).first();
        if (!sBal) {
          await insertAndReturn(tx, 'seller_balances', {
            seller_id: escrow.seller_id,
            balance: 0,
            withdrawable_balance: 0,
            updated_at: toDbTimestamp(new Date()),
          });
          sBal = { balance: 0, withdrawable_balance: 0 };
        }
        await tx('seller_balances')
          .where({ seller_id: escrow.seller_id })
          .update({
            balance: Number(sBal.balance || 0) + remainderSeller,
            withdrawable_balance: Number(sBal.withdrawable_balance || 0) + remainderSeller,
            updated_at: toDbTimestamp(new Date()),
          });
        await insertAndReturn(tx, 'seller_balance_transactions', {
          seller_id: escrow.seller_id,
          amount: remainderSeller,
          type: 'escrow_partial_release',
          order_id: orderId,
          timestamp: toDbTimestamp(new Date()),
          metadata: toDbJson({ refund_to_buyer: refund, seller_remainder: remainderSeller }),
        });
      }

      const legs: any[] = [
        {
          account_type: 'escrow_pool',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'debit',
          amount: gross,
          description: `Penyelesaian dispute escrow order ${orderId}`,
        },
      ];
      if (refund > 0) {
        legs.push({
          account_type: 'buyer_wallet',
          owner_id: escrow.buyer_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: refund,
          description: `Refund dispute order ${orderId}`,
        });
      }
      if (remainderSeller > 0) {
        legs.push({
          account_type: 'seller_withdrawable',
          owner_id: escrow.seller_id,
          order_id: orderId,
          entry_type: 'credit',
          amount: remainderSeller,
          description: `Sisa escrow setelah partial refund order ${orderId}`,
        });
      }
      await this.recordJournal(legs, tx);
      return {
        refunded: true,
        refundAmount: refund,
        remainderSeller,
        escrow: await this.findEscrowByOrderId(orderId, tx),
      };
    });
  }

  /**
   * Race-safe atomic balance deduction for buyer withdrawals & balance checkouts.
   */
  static async atomicDeductUserBalance(userId, amount, { type = 'withdrawal', orderId = null, metadata = {}, signature = null } = {}) {
    const deductAmount = Number(amount);
    if (!Number.isFinite(deductAmount) || deductAmount <= 0) {
      throw new Error('Nominal penarikan harus lebih dari 0');
    }

    if (getProviderName() === 'supabase') {
      const current = await FinanceModel.getUserBalance(userId);
      if (!current.exists || current.balance < deductAmount) {
        throw new Error('Saldo tidak mencukupi');
      }
      const nextBalance = current.balance - deductAmount;
      const nextWithdrawable = Math.max(0, current.withdrawable_balance - deductAmount);

      const { data: updated, error } = await supabase
        .from('user_balances')
        .update({
          balance: nextBalance,
          withdrawable_balance: nextWithdrawable,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .gte('balance', deductAmount)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!updated) throw new Error('Saldo berubah bersamaan (concurrent update). Silakan coba lagi.');

      await FinanceModel.recordUserTransaction({
        userId,
        amount: -deductAmount,
        type,
        orderId,
        metadata,
        signature,
      });

      return Number(updated.balance);
    }

    return runTransaction(async (tx) => {
      const query = tx('user_balances').where({ user_id: userId });
      if (getProviderName() === 'postgres' || getProviderName() === 'mysql') {
        query.forUpdate();
      }
      const current = await query.first();
      if (!current || Number(current.balance) < deductAmount) {
        throw new Error('Saldo tidak mencukupi');
      }
      const nextBalance = Number(current.balance) - deductAmount;
      const nextWithdrawable = Math.max(0, Number(current.withdrawable_balance ?? current.balance) - deductAmount);
      await tx('user_balances')
        .where({ user_id: userId })
        .update({
          balance: nextBalance,
          withdrawable_balance: nextWithdrawable,
          updated_at: toDbTimestamp(new Date()),
        });
      await insertAndReturn(tx, 'user_balance_transactions', {
        user_id: userId,
        amount: -deductAmount,
        type,
        order_id: orderId,
        timestamp: toDbTimestamp(new Date()),
        signature: signature || crypto.randomBytes(16).toString('hex'),
        metadata: toDbJson(metadata),
      });
      return nextBalance;
    });
  }

  /**
   * Race-safe atomic balance deduction for seller withdrawals.
   */
  static async atomicDeductSellerBalance(sellerId, amount, { type = 'withdrawal', orderId = null, metadata = {}, signature = null } = {}) {
    const deductAmount = Number(amount);
    if (!Number.isFinite(deductAmount) || deductAmount <= 0) {
      throw new Error('Nominal penarikan harus lebih dari 0');
    }

    if (getProviderName() === 'supabase') {
      const current = await FinanceModel.getSellerBalance(sellerId);
      if (!current.exists || current.withdrawable_balance < deductAmount) {
        throw new Error('Saldo withdrawable tidak mencukupi');
      }
      const nextWithdrawable = current.withdrawable_balance - deductAmount;
      const nextBalance = Math.max(0, current.balance - deductAmount);

      const { data: updated, error } = await supabase
        .from('seller_balances')
        .update({
          balance: nextBalance,
          withdrawable_balance: nextWithdrawable,
          updated_at: new Date().toISOString(),
        })
        .eq('seller_id', sellerId)
        .gte('withdrawable_balance', deductAmount)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!updated) throw new Error('Saldo berubah bersamaan (concurrent update). Silakan coba lagi.');

      await FinanceModel.recordSellerTransaction({
        sellerId,
        amount: -deductAmount,
        type,
        orderId,
        metadata,
        signature,
      });

      return Number(updated.withdrawable_balance);
    }

    return runTransaction(async (tx) => {
      const query = tx('seller_balances').where({ seller_id: sellerId });
      if (getProviderName() === 'postgres' || getProviderName() === 'mysql') {
        query.forUpdate();
      }
      const current = await query.first();
      if (!current || Number(current.withdrawable_balance) < deductAmount) {
        throw new Error('Saldo withdrawable tidak mencukupi');
      }
      const nextWithdrawable = Number(current.withdrawable_balance) - deductAmount;
      const nextBalance = Math.max(0, Number(current.balance) - deductAmount);
      await tx('seller_balances')
        .where({ seller_id: sellerId })
        .update({
          balance: nextBalance,
          withdrawable_balance: nextWithdrawable,
          updated_at: toDbTimestamp(new Date()),
        });
      await insertAndReturn(tx, 'seller_balance_transactions', {
        seller_id: sellerId,
        amount: -deductAmount,
        type,
        order_id: orderId,
        timestamp: toDbTimestamp(new Date()),
        signature: signature || crypto.randomBytes(16).toString('hex'),
        metadata: toDbJson(metadata),
      });
      return nextWithdrawable;
    });
  }

  static async listSellerLedger(sellerId, { from = null, to = null, limit = 200 } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('ledger_entries')
        .select('*')
        .eq('owner_id', sellerId)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (from) q = q.gte('created_at', from);
      if (to) q = q.lte('created_at', to);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }

    let qb = getKnex()('ledger_entries')
      .where({ owner_id: sellerId })
      .orderBy('created_at', 'desc')
      .limit(limit);
    if (from) qb = qb.where('created_at', '>=', toDbTimestamp(from));
    if (to) qb = qb.where('created_at', '<=', toDbTimestamp(to));
    return qb;
  }

  static async getSellerBookkeeping(sellerId, { from = null, to = null, limit = 200 } = {}) {
    const [allEscrows, ledgerEntries] = await Promise.all([
      this.listEscrows({ sellerId, limit }),
      this.listSellerLedger(sellerId, { from, to, limit }),
    ]);

    const escrows = (allEscrows || []).filter((row) => {
      if (from && row.created_at < from) return false;
      if (to && row.created_at > to) return false;
      return true;
    });

    const summary = escrows.reduce(
      (acc, row) => {
        if (row.status === 'held') acc.held_amount += Number(row.net_seller_amount || 0);
        else if (row.status === 'frozen') acc.frozen_amount += Number(row.net_seller_amount || 0);
        else if (row.status === 'released') {
          acc.released_net += Number(row.net_seller_amount || 0);
          acc.total_fee_paid += Number(row.platform_fee || 0);
        }
        return acc;
      },
      { held_amount: 0, frozen_amount: 0, released_net: 0, total_fee_paid: 0 }
    );

    return { summary, escrows, ledger_entries: ledgerEntries || [] };
  }
}

module.exports = EscrowLedgerModel;
