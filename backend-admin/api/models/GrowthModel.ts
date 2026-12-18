const crypto = require('crypto');
const supabase = require('../config/supabase');
const { getKnex, isSqlProvider } = require('../database/provider');
const {
  fromDbBoolean,
  generateUuid,
  insertAndReturn,
  runTransaction,
  toDbBoolean,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');
const ProductModel = require('./ProductModel');
const SellerModel = require('./SellerModel');

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function computeDeliveryFeeFromSeller(seller: any, distanceKm: number | null) {
  const baseFee = Number(seller?.delivery_fee || 0);
  const perKmFee = Number(seller?.per_km_fee ?? 2500);
  const minFee = Number(seller?.min_delivery_fee ?? 5000);
  if (distanceKm == null) return Math.max(minFee, baseFee);
  return Math.max(minFee, baseFee + Math.ceil(distanceKm) * perKmFee);
}

class GrowthModel {
  static async findNearbyStores({
    lat,
    lng,
    radiusKm = 15,
    onlyVerified = false,
    search = '',
  }: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    onlyVerified?: boolean;
    search?: string;
  }) {
    const sellers = await SellerModel.findAll('*');
    const q = String(search || '').trim().toLowerCase();

    const results = (sellers || [])
      .filter((s: any) => !fromDbBoolean(s.is_suspended))
      .filter((s: any) => (!onlyVerified ? true : fromDbBoolean(s.is_verified_umkm)))
      .filter((s: any) => {
        if (!q) return true;
        return (
          String(s.store_name || '').toLowerCase().includes(q) ||
          String(s.kecamatan || '').toLowerCase().includes(q) ||
          String(s.kabupaten || '').toLowerCase().includes(q)
        );
      })
      .map((s: any) => {
        const sLat = s.latitude != null ? Number(s.latitude) : null;
        const sLng = s.longitude != null ? Number(s.longitude) : null;
        const dist =
          lat != null && lng != null && sLat != null && sLng != null
            ? haversineKm(lat, lng, sLat, sLng)
            : null;
        const estimatedFee = computeDeliveryFeeFromSeller(s, dist);
        return {
          id: s.id,
          store_name: s.store_name,
          store_image_url: s.store_image_url || null,
          store_address: s.store_address || null,
          kecamatan: s.kecamatan || null,
          kabupaten: s.kabupaten || null,
          provinsi: s.provinsi || null,
          latitude: sLat,
          longitude: sLng,
          is_verified_umkm: fromDbBoolean(s.is_verified_umkm),
          kyc_status: s.kyc_status || 'unverified',
          is_delivery_available: fromDbBoolean(s.is_delivery_available),
          delivery_fee: Number(s.delivery_fee || 0),
          per_km_fee: Number(s.per_km_fee ?? 2500),
          min_delivery_fee: Number(s.min_delivery_fee ?? 5000),
          max_delivery_radius_km: Number(s.max_delivery_radius_km ?? 25),
          distance_km: dist,
          estimated_delivery_fee: estimatedFee,
        };
      })
      .filter((s: any) => {
        if (lat != null && lng != null && s.distance_km != null) {
          return s.distance_km <= radiusKm;
        }
        return true;
      })
      .sort((a: any, b: any) => {
        if (a.distance_km == null && b.distance_km == null) return 0;
        if (a.distance_km == null) return 1;
        if (b.distance_km == null) return -1;
        return a.distance_km - b.distance_km;
      });

    return results;
  }

  static async calculateDynamicDeliveryQuote({
    sellerId,
    buyerLat,
    buyerLng,
    pickupMethod = 'diantar',
  }: {
    sellerId: string;
    buyerLat: number;
    buyerLng: number;
    pickupMethod?: 'diantar' | 'diambil';
  }) {
    const seller = await SellerModel.findById(sellerId);
    if (!seller) throw Object.assign(new Error('Toko tidak ditemukan'), { status: 404 });

    if (pickupMethod === 'diambil') {
      return {
        seller_id: sellerId,
        pickup_method: 'diambil',
        distance_km:
          seller.latitude != null && seller.longitude != null
            ? haversineKm(buyerLat, buyerLng, Number(seller.latitude), Number(seller.longitude))
            : null,
        delivery_fee: 0,
        within_radius: true,
        max_delivery_radius_km: Number(seller.max_delivery_radius_km ?? 25),
      };
    }

    const sLat = seller.latitude != null ? Number(seller.latitude) : null;
    const sLng = seller.longitude != null ? Number(seller.longitude) : null;
    const dist = sLat != null && sLng != null ? haversineKm(buyerLat, buyerLng, sLat, sLng) : null;
    const maxRadius = Number(seller.max_delivery_radius_km ?? 25);
    const fee = computeDeliveryFeeFromSeller(seller, dist);
    return {
      seller_id: sellerId,
      pickup_method: 'diantar',
      distance_km: dist,
      delivery_fee: fee,
      per_km_fee: Number(seller.per_km_fee ?? 2500),
      min_delivery_fee: Number(seller.min_delivery_fee ?? 5000),
      max_delivery_radius_km: maxRadius,
      within_radius: dist == null ? true : dist <= maxRadius,
      is_delivery_available: fromDbBoolean(seller.is_delivery_available),
    };
  }

  // === VOUCHERS ===
  static async listVouchers({
    sellerId,
    activeOnly = false,
  }: {
    sellerId?: string;
    activeOnly?: boolean;
  } = {}) {
    if (!isSqlProvider()) {
      let q = supabase.from('vouchers').select('*').order('created_at', { ascending: false });
      if (sellerId) q = q.eq('seller_id', sellerId);
      if (activeOnly) q = q.eq('is_active', true);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    let q = getKnex()('vouchers').select('*').orderBy('created_at', 'desc');
    if (sellerId) q = q.where({ seller_id: sellerId });
    if (activeOnly) q = q.where('is_active', toDbBoolean(true));
    const rows = await q;
    return rows.map((r: any) => ({ ...r, is_active: fromDbBoolean(r.is_active) }));
  }

  static async createVoucher(payload: any) {
    const now = new Date();
    const rowData = {
      id: generateUuid(),
      code: String(payload.code).trim().toUpperCase(),
      title: payload.title,
      description: payload.description || null,
      scope: payload.seller_id ? 'seller' : payload.scope || 'platform',
      seller_id: payload.seller_id || null,
      discount_type: payload.discount_type,
      discount_value: Number(payload.discount_value),
      max_discount: payload.max_discount != null ? Number(payload.max_discount) : null,
      min_purchase: Number(payload.min_purchase || 0),
      quota_total: Number(payload.quota_total || 100),
      quota_used: 0,
      per_user_limit: Number(payload.per_user_limit || 1),
      start_time: isSqlProvider() ? toDbTimestamp(payload.start_time) : new Date(payload.start_time).toISOString(),
      end_time: isSqlProvider() ? toDbTimestamp(payload.end_time) : new Date(payload.end_time).toISOString(),
      is_active: isSqlProvider() ? toDbBoolean(true) : true,
      created_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    if (!isSqlProvider()) {
      const { data, error } = await supabase.from('vouchers').insert([rowData]).select('*').single();
      if (error) throw error;
      return data;
    }
    const inserted = await insertAndReturn(getKnex(), 'vouchers', rowData);
    return { ...inserted, is_active: fromDbBoolean(inserted.is_active) };
  }

  static async updateVoucher(id: string, payload: any) {
    const now = new Date();
    const updates: Record<string, any> = {
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };
    for (const key of [
      'title',
      'description',
      'discount_type',
      'discount_value',
      'max_discount',
      'min_purchase',
      'quota_total',
      'per_user_limit',
      'start_time',
      'end_time',
    ]) {
      if (payload[key] !== undefined) updates[key] = payload[key];
    }
    if (payload.is_active !== undefined) {
      updates.is_active = isSqlProvider() ? toDbBoolean(Boolean(payload.is_active)) : Boolean(payload.is_active);
    }

    if (!isSqlProvider()) {
      const { data, error } = await supabase.from('vouchers').update(updates).eq('id', id).select('*').single();
      if (error) throw error;
      return data;
    }
    const row = await updateAndReturn(getKnex(), 'vouchers', { id }, updates);
    return row ? { ...row, is_active: fromDbBoolean(row.is_active) } : null;
  }

  static async deleteVoucher(id: string, sellerId?: string) {
    if (!isSqlProvider()) {
      let q = supabase.from('vouchers').delete().eq('id', id);
      if (sellerId) q = q.eq('seller_id', sellerId);
      const { error } = await q;
      if (error) throw error;
      return true;
    }
    let q = getKnex()('vouchers').where({ id });
    if (sellerId) q = q.where({ seller_id: sellerId });
    await q.del();
    return true;
  }

  static async validateVoucherForOrder({
    code,
    userId,
    sellerId,
    subtotal,
  }: {
    code: string;
    userId?: string;
    sellerId?: string | null;
    subtotal: number;
  }) {
    const normalized = String(code || '').trim().toUpperCase();
    let voucher: any;
    if (!isSqlProvider()) {
      const { data } = await supabase.from('vouchers').select('*').eq('code', normalized).maybeSingle();
      voucher = data;
    } else {
      voucher = await getKnex()('vouchers').where({ code: normalized }).first();
      if (voucher) voucher.is_active = fromDbBoolean(voucher.is_active);
    }

    if (!voucher || !voucher.is_active) {
      return { valid: false, reason: 'Kode voucher tidak ditemukan atau nonaktif' };
    }
    const now = Date.now();
    if (voucher.start_time && new Date(voucher.start_time).getTime() > now) {
      return { valid: false, reason: 'Promo voucher belum dimulai' };
    }
    if (voucher.end_time && new Date(voucher.end_time).getTime() < now) {
      return { valid: false, reason: 'Voucher sudah kadaluarsa' };
    }
    if (Number(voucher.quota_used || 0) >= Number(voucher.quota_total || 0)) {
      return { valid: false, reason: 'Kuota voucher sudah habis' };
    }
    if (voucher.seller_id && sellerId && String(voucher.seller_id) !== String(sellerId)) {
      return { valid: false, reason: 'Voucher khusus toko tertentu dan tidak berlaku di toko ini' };
    }
    if (subtotal < Number(voucher.min_purchase || 0)) {
      return {
        valid: false,
        reason: `Minimal belanja Rp ${Number(voucher.min_purchase || 0).toLocaleString('id-ID')}`,
      };
    }

    if (userId) {
      let usedCount = 0;
      if (!isSqlProvider()) {
        const { count } = await supabase
          .from('voucher_usages')
          .select('*', { count: 'exact', head: true })
          .eq('voucher_id', voucher.id)
          .eq('user_id', userId);
        usedCount = count || 0;
      } else {
        const row = await getKnex()('voucher_usages')
          .where({ voucher_id: voucher.id, user_id: userId })
          .count('* as cnt')
          .first();
        usedCount = Number(row?.cnt || 0);
      }
      if (usedCount >= Number(voucher.per_user_limit || 1)) {
        return { valid: false, reason: 'Batas pemakaian voucher per akun sudah tercapai' };
      }
    }

    let discountAmount = 0;
    if (voucher.discount_type === 'percentage') {
      discountAmount = Math.round((subtotal * Number(voucher.discount_value || 0)) / 100);
      if (voucher.max_discount != null) {
        discountAmount = Math.min(discountAmount, Number(voucher.max_discount));
      }
    } else {
      discountAmount = Math.min(subtotal, Number(voucher.discount_value || 0));
    }

    return { valid: true, voucher, discountAmount };
  }

  static async consumeVoucher({
    voucherId,
    userId,
    orderId,
    discountAmount,
  }: {
    voucherId: string;
    userId: string;
    orderId: string;
    discountAmount: number;
  }) {
    const now = new Date();
    if (!isSqlProvider()) {
      await supabase.from('voucher_usages').insert([
        {
          id: generateUuid(),
          voucher_id: voucherId,
          user_id: userId,
          order_id: orderId,
          discount_amount: discountAmount,
          used_at: now.toISOString(),
        },
      ]);
      const { data: v } = await supabase.from('vouchers').select('quota_used').eq('id', voucherId).single();
      await supabase
        .from('vouchers')
        .update({ quota_used: Number(v?.quota_used || 0) + 1, updated_at: now.toISOString() })
        .eq('id', voucherId);
      return;
    }

    await runTransaction(async (trx: any) => {
      await insertAndReturn(trx, 'voucher_usages', {
        voucher_id: voucherId,
        user_id: userId,
        order_id: orderId,
        discount_amount: discountAmount,
        used_at: toDbTimestamp(now),
      });
      await trx('vouchers').where({ id: voucherId }).increment('quota_used', 1);
    });
  }

  // === LOYALTY COINS ===
  static async getLoyaltyWallet(userId: string) {
    let wallet: any = null;
    let transactions: any[] = [];
    if (!isSqlProvider()) {
      const [{ data: w }, { data: txs }] = await Promise.all([
        supabase.from('loyalty_wallets').select('*').eq('user_id', userId).maybeSingle(),
        supabase
          .from('loyalty_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50),
      ]);
      wallet = w;
      transactions = txs || [];
    } else {
      const db = getKnex();
      wallet = await db('loyalty_wallets').where({ user_id: userId }).first();
      transactions = await db('loyalty_transactions')
        .where({ user_id: userId })
        .orderBy('created_at', 'desc')
        .limit(50);
    }
    return {
      wallet: wallet || { user_id: userId, coins_balance: 0, lifetime_earned: 0, tier: 'Bronze' },
      transactions,
    };
  }

  static computeTier(lifetimeEarned: number) {
    if (lifetimeEarned >= 250000) return 'Platinum';
    if (lifetimeEarned >= 50000) return 'Gold';
    if (lifetimeEarned >= 10000) return 'Silver';
    return 'Bronze';
  }

  static async awardLoyaltyCoins({
    userId,
    orderId,
    coins,
    description,
  }: {
    userId: string;
    orderId?: string | null;
    coins: number;
    description: string;
  }) {
    if (coins <= 0) return null;
    const now = new Date();
    const { wallet } = await this.getLoyaltyWallet(userId);
    const nextBalance = Number(wallet.coins_balance || 0) + coins;
    const nextLifetime = Number(wallet.lifetime_earned || 0) + coins;
    const nextTier = this.computeTier(nextLifetime);

    if (!isSqlProvider()) {
      await supabase.from('loyalty_wallets').upsert(
        {
          user_id: userId,
          coins_balance: nextBalance,
          lifetime_earned: nextLifetime,
          tier: nextTier,
          updated_at: now.toISOString(),
        },
        { onConflict: 'user_id' }
      );
      await supabase.from('loyalty_transactions').insert([
        {
          id: generateUuid(),
          user_id: userId,
          order_id: orderId || null,
          delta: coins,
          tx_type: 'earn_order',
          description,
          created_at: now.toISOString(),
        },
      ]);
      return { coins_balance: nextBalance, tier: nextTier };
    }

    return runTransaction(async (trx: any) => {
      const existing = await trx('loyalty_wallets').where({ user_id: userId }).first();
      if (existing) {
        await trx('loyalty_wallets')
          .where({ user_id: userId })
          .update({
            coins_balance: Number(existing.coins_balance || 0) + coins,
            lifetime_earned: Number(existing.lifetime_earned || 0) + coins,
            tier: this.computeTier(Number(existing.lifetime_earned || 0) + coins),
            updated_at: toDbTimestamp(now),
          });
      } else {
        await insertAndReturn(trx, 'loyalty_wallets', {
          user_id: userId,
          coins_balance: coins,
          lifetime_earned: coins,
          tier: this.computeTier(coins),
          updated_at: toDbTimestamp(now),
        });
      }
      await insertAndReturn(trx, 'loyalty_transactions', {
        user_id: userId,
        order_id: orderId || null,
        delta: coins,
        tx_type: 'earn_order',
        description,
        created_at: toDbTimestamp(now),
      });
      return { coins_balance: nextBalance, tier: nextTier };
    });
  }

  static async redeemLoyaltyCoins({
    userId,
    orderId,
    coinsRequested,
  }: {
    userId: string;
    orderId: string;
    coinsRequested: number;
  }) {
    const reqCoins = Math.floor(Number(coinsRequested || 0));
    if (reqCoins <= 0) return { coinsRedeemed: 0 };

    const { wallet } = await this.getLoyaltyWallet(userId);
    const available = Number(wallet.coins_balance || 0);
    const coinsToUse = Math.min(reqCoins, available);
    if (coinsToUse <= 0) return { coinsRedeemed: 0 };

    const now = new Date();
    if (!isSqlProvider()) {
      await supabase
        .from('loyalty_wallets')
        .update({ coins_balance: available - coinsToUse, updated_at: now.toISOString() })
        .eq('user_id', userId);
      await supabase.from('loyalty_transactions').insert([
        {
          id: generateUuid(),
          user_id: userId,
          order_id: orderId,
          delta: -coinsToUse,
          tx_type: 'redeem_checkout',
          description: `Redeem ${coinsToUse} koin pada order #${orderId.slice(0, 8)}`,
          created_at: now.toISOString(),
        },
      ]);
      return { coinsRedeemed: coinsToUse };
    }

    await runTransaction(async (trx: any) => {
      const updated = await trx('loyalty_wallets')
        .where({ user_id: userId })
        .andWhere('coins_balance', '>=', coinsToUse)
        .decrement('coins_balance', coinsToUse);
      if (!updated) throw new Error('Saldo koin loyalty tidak mencukupi');
      await insertAndReturn(trx, 'loyalty_transactions', {
        user_id: userId,
        order_id: orderId,
        delta: -coinsToUse,
        tx_type: 'redeem_checkout',
        description: `Redeem ${coinsToUse} koin pada order #${orderId.slice(0, 8)}`,
        created_at: toDbTimestamp(now),
      });
    });
    return { coinsRedeemed: coinsToUse };
  }

  // === AFFILIATE LOKAL ===
  static async createOrGetAffiliateLink({ userId, productId }: { userId: string; productId: string }) {
    if (!isSqlProvider()) {
      const { data: existing } = await supabase
        .from('affiliate_links')
        .select('*')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .maybeSingle();
      if (existing) return existing;

      const code = `AF${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const { data, error } = await supabase
        .from('affiliate_links')
        .insert([
          {
            id: generateUuid(),
            user_id: userId,
            product_id: productId,
            code,
            commission_rate_bps: 300,
            clicks_count: 0,
            conversions_count: 0,
            total_commission_earned: 0,
            created_at: new Date().toISOString(),
          },
        ])
        .select('*')
        .single();
      if (error) throw error;
      return data;
    }

    const db = getKnex();
    const existing = await db('affiliate_links').where({ user_id: userId, product_id: productId }).first();
    if (existing) return existing;
    const code = `AF${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return insertAndReturn(db, 'affiliate_links', {
      user_id: userId,
      product_id: productId,
      code,
      commission_rate_bps: 300,
      clicks_count: 0,
      conversions_count: 0,
      total_commission_earned: 0,
      created_at: toDbTimestamp(new Date()),
    });
  }

  static async listAffiliateStats(userId: string) {
    if (!isSqlProvider()) {
      const [{ data: links }, { data: commissions }] = await Promise.all([
        supabase
          .from('affiliate_links')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('affiliate_commissions')
          .select('*')
          .eq('affiliate_user_id', userId)
          .order('created_at', { ascending: false }),
      ]);
      return { links: links || [], commissions: commissions || [] };
    }
    const db = getKnex();
    const [links, commissions] = await Promise.all([
      db('affiliate_links as al')
        .leftJoin('products as p', 'al.product_id', 'p.id')
        .where('al.user_id', userId)
        .select('al.*', 'p.product_name', 'p.product_price', 'p.product_image_url')
        .orderBy('al.created_at', 'desc'),
      db('affiliate_commissions')
        .where({ affiliate_user_id: userId })
        .orderBy('created_at', 'desc'),
    ]);
    return { links, commissions };
  }

  static async trackAffiliateClick(code: string) {
    const normalized = String(code || '').trim().toUpperCase();
    if (!isSqlProvider()) {
      const { data } = await supabase.from('affiliate_links').select('*').eq('code', normalized).maybeSingle();
      if (!data) return null;
      await supabase
        .from('affiliate_links')
        .update({ clicks_count: Number(data.clicks_count || 0) + 1 })
        .eq('id', data.id);
      return data;
    }
    const db = getKnex();
    await db('affiliate_links').where({ code: normalized }).increment('clicks_count', 1);
    return db('affiliate_links').where({ code: normalized }).first();
  }

  static async recordAffiliateOrderAttribution({
    affiliateCode,
    orderId,
    buyerId,
    orderAmount,
  }: {
    affiliateCode: string;
    orderId: string;
    buyerId: string;
    orderAmount: number;
  }) {
    const normalized = String(affiliateCode || '').trim().toUpperCase();
    let link: any = null;
    if (!isSqlProvider()) {
      const { data } = await supabase.from('affiliate_links').select('*').eq('code', normalized).maybeSingle();
      link = data;
    } else {
      link = await getKnex()('affiliate_links').where({ code: normalized }).first();
    }
    if (!link || String(link.user_id) === String(buyerId)) return null;

    const commissionAmount = Math.round((orderAmount * Number(link.commission_rate_bps || 300)) / 10000);
    if (commissionAmount <= 0) return null;

    if (!isSqlProvider()) {
      const { data } = await supabase
        .from('affiliate_commissions')
        .insert([
          {
            id: generateUuid(),
            affiliate_link_id: link.id,
            affiliate_user_id: link.user_id,
            order_id: orderId,
            commission_amount: commissionAmount,
            status: 'pending',
            created_at: new Date().toISOString(),
          },
        ])
        .select('*')
        .single();
      return data;
    }

    return insertAndReturn(getKnex(), 'affiliate_commissions', {
      affiliate_link_id: link.id,
      affiliate_user_id: link.user_id,
      order_id: orderId,
      commission_amount: commissionAmount,
      status: 'pending',
      created_at: toDbTimestamp(new Date()),
    });
  }

  static async releaseAffiliateCommissionForOrder(orderId: string) {
    const now = new Date();
    let comm: any = null;
    if (!isSqlProvider()) {
      const { data } = await supabase
        .from('affiliate_commissions')
        .select('*')
        .eq('order_id', orderId)
        .eq('status', 'pending')
        .maybeSingle();
      comm = data;
      if (!comm) return null;
      await supabase
        .from('affiliate_commissions')
        .update({ status: 'paid', released_at: now.toISOString() })
        .eq('id', comm.id);
      const { data: link } = await supabase
        .from('affiliate_links')
        .select('*')
        .eq('id', comm.affiliate_link_id)
        .single();
      if (link) {
        await supabase
          .from('affiliate_links')
          .update({
            conversions_count: Number(link.conversions_count || 0) + 1,
            total_commission_earned: Number(link.total_commission_earned || 0) + Number(comm.commission_amount || 0),
          })
          .eq('id', link.id);
      }
    } else {
      const db = getKnex();
      comm = await db('affiliate_commissions').where({ order_id: orderId, status: 'pending' }).first();
      if (!comm) return null;
      await db('affiliate_commissions')
        .where({ id: comm.id })
        .update({ status: 'paid', released_at: toDbTimestamp(now) });
      await db('affiliate_links')
        .where({ id: comm.affiliate_link_id })
        .increment('conversions_count', 1)
        .increment('total_commission_earned', Number(comm.commission_amount || 0));
    }

    await this.awardLoyaltyCoins({
      userId: comm.affiliate_user_id,
      orderId,
      coins: Number(comm.commission_amount || 0),
      description: `Komisi Affiliate order #${orderId.slice(0, 8)}`,
    });
    return comm;
  }

  // === WISHLIST ===
  static async listWishlist(userId: string) {
    let rows: any[] = [];
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('wishlists')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      rows = data || [];
    } else {
      rows = await getKnex()('wishlists').where({ user_id: userId }).orderBy('created_at', 'desc');
    }
    if (!rows.length) return [];

    const productIds = [...new Set(rows.map((r) => r.product_id))];
    const products = await ProductModel.findByIds(productIds);
    const pMap = new Map(products.map((p: any) => [p.id, p]));
    return rows.map((r) => ({ ...r, product: pMap.get(r.product_id) || null }));
  }

  static async toggleWishlist({
    userId,
    productId,
    variantId = null,
  }: {
    userId: string;
    productId: string;
    variantId?: string | null;
  }) {
    if (!isSqlProvider()) {
      let q = supabase.from('wishlists').select('*').eq('user_id', userId).eq('product_id', productId);
      if (variantId) q = q.eq('variant_id', variantId);
      const { data: existing, error: lookupError } = await q.limit(1);
      if (lookupError) throw lookupError;
      if (existing?.[0]) {
        const { error } = await supabase.from('wishlists').delete().eq('id', existing[0].id);
        if (error) throw error;
        return { wishlisted: false };
      }
      const wishlistRecord: Record<string, any> = {
        id: generateUuid(),
        user_id: userId,
        product_id: productId,
        created_at: new Date().toISOString(),
      };
      if (variantId) wishlistRecord.variant_id = variantId;
      const { error } = await supabase.from('wishlists').insert([wishlistRecord]);
      if (error) throw error;
      return { wishlisted: true };
    }

    const db = getKnex();
    const existing = await db('wishlists').where({ user_id: userId, product_id: productId }).first();
    if (existing) {
      await db('wishlists').where({ id: existing.id }).del();
      return { wishlisted: false };
    }
    const wishlistRecord: Record<string, any> = {
      id: generateUuid(),
      user_id: userId,
      product_id: productId,
      created_at: toDbTimestamp(new Date()),
    };
    if (variantId) wishlistRecord.variant_id = variantId;
    await insertAndReturn(db, 'wishlists', wishlistRecord);
    return { wishlisted: true };
  }
}

module.exports = GrowthModel;
