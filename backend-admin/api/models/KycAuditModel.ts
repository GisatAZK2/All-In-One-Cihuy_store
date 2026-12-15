const supabase = require('../config/supabase');
const { getKnex, isSqlProvider } = require('../database/provider');
const {
  generateUuid,
  insertAndReturn,
  toDbBoolean,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');
const NotificationModel = require('./NotificationModel');
const SellerModel = require('./SellerModel');

class KycAuditModel {
  static async submitKyc({
    sellerId,
    ownerFullName,
    ktpNumberMasked,
    ktpImageUrl,
    nibNumber = null,
    businessDocUrl = null,
    storePhotoUrl = null,
  }: {
    sellerId: string;
    ownerFullName?: string;
    ktpNumberMasked?: string;
    ktpImageUrl?: string;
    nibNumber?: string | null;
    businessDocUrl?: string | null;
    storePhotoUrl?: string | null;
  }) {
    const now = new Date();
    const id = generateUuid();
    const payload = {
      id,
      seller_id: sellerId,
      owner_full_name: ownerFullName || null,
      ktp_number_masked: ktpNumberMasked || null,
      ktp_image_url: ktpImageUrl || null,
      nib_number: nibNumber,
      business_doc_url: businessDocUrl,
      store_photo_url: storePhotoUrl,
      status: 'pending',
      created_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    let submission: any;
    if (!isSqlProvider()) {
      const { data, error } = await supabase.from('seller_kyc_submissions').insert([payload]).select('*').single();
      if (error) throw error;
      submission = data;
    } else {
      submission = await insertAndReturn(getKnex(), 'seller_kyc_submissions', payload);
    }

    await SellerModel.updateById(sellerId, {
      kyc_status: 'pending',
      updated_at: now.toISOString(),
    });

    return submission;
  }

  static async getLatestBySeller(sellerId: string) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('seller_kyc_submissions')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) throw error;
      return data?.[0] || null;
    }
    return getKnex()('seller_kyc_submissions')
      .where({ seller_id: sellerId })
      .orderBy('created_at', 'desc')
      .first();
  }

  static async listAllKyc({ status }: { status?: string } = {}) {
    if (!isSqlProvider()) {
      let query = supabase
        .from('seller_kyc_submissions')
        .select('*')
        .order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);
      const { data, error } = await query;
      if (error) throw error;

      const sellerIds = [...new Set((data || []).map((r: any) => r.seller_id).filter(Boolean))];
      const sellers = sellerIds.length
        ? await SellerModel.findByIds(sellerIds, ['id', 'store_name', 'email', 'is_verified_umkm', 'is_suspended'])
        : [];
      const sellerMap = new Map(sellers.map((s: any) => [s.id, s]));
      return (data || []).map((row: any) => ({ ...row, seller: sellerMap.get(row.seller_id) || null }));
    }

    let query = getKnex()('seller_kyc_submissions as k')
      .leftJoin('sellers as s', 'k.seller_id', 's.id')
      .select('k.*', 's.store_name', 's.email as seller_email', 's.is_verified_umkm', 's.is_suspended')
      .orderBy('k.created_at', 'desc');
    if (status) query = query.where('k.status', status);
    return query;
  }

  static async reviewKyc({
    kycId,
    adminId,
    decision,
    notes,
  }: {
    kycId: string;
    adminId: string;
    decision: 'approved' | 'rejected';
    notes?: string;
  }) {
    const now = new Date();
    const updates = {
      status: decision,
      reviewer_admin_id: adminId,
      review_notes: notes || null,
      reviewed_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    let updated: any;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('seller_kyc_submissions')
        .update(updates)
        .eq('id', kycId)
        .select('*')
        .single();
      if (error) throw error;
      updated = data;
    } else {
      updated = await updateAndReturn(getKnex(), 'seller_kyc_submissions', { id: kycId }, updates);
    }
    if (!updated) throw new Error('Pengajuan KYC tidak ditemukan');

    const isApproved = decision === 'approved';
    await SellerModel.updateById(updated.seller_id, {
      kyc_status: decision,
      is_verified_umkm: isSqlProvider() ? toDbBoolean(isApproved) : isApproved,
      verified_at: isApproved ? (isSqlProvider() ? toDbTimestamp(now) : now.toISOString()) : null,
      updated_at: now.toISOString(),
    });

    await Promise.all([
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: updated.seller_id,
        title: isApproved ? 'Selamat! Toko Anda Terverifikasi UMKM' : 'Pengajuan Verifikasi KYC Ditolak',
        message: isApproved
          ? 'Badge "UMKM Terverifikasi" kini aktif di halaman toko dan seluruh produk Anda.'
          : `Pengajuan KYC ditolak: ${notes || 'Dokumen belum memenuhi syarat. Silakan unggah ulang.'}`,
        category: 'kyc',
        linkUrl: '/seller/kyc',
        metadata: { kyc_id: kycId, decision },
      }),
      NotificationModel.logAdminAudit({
        adminId,
        action: `kyc.${decision}`,
        targetType: 'seller_kyc',
        targetId: kycId,
        details: { seller_id: updated.seller_id, notes: notes || null },
      }),
    ]).catch(() => {});

    return updated;
  }

  static async suspendSeller({
    sellerId,
    adminId,
    reason,
  }: {
    sellerId: string;
    adminId: string;
    reason: string;
  }) {
    const now = new Date();
    const updated = await SellerModel.updateById(sellerId, {
      is_suspended: isSqlProvider() ? toDbBoolean(true) : true,
      suspended_reason: reason,
      suspended_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      updated_at: now.toISOString(),
    });

    await Promise.all([
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: sellerId,
        title: 'Toko Dinonaktifkan Sementara oleh Admin',
        message: `Toko Anda disuspend sementara dengan alasan: ${reason}`,
        category: 'moderation',
        linkUrl: '/seller/kyc',
      }),
      NotificationModel.logAdminAudit({
        adminId,
        action: 'seller.suspend',
        targetType: 'seller',
        targetId: sellerId,
        details: { reason },
      }),
    ]).catch(() => {});

    return updated;
  }

  static async restoreSeller({ sellerId, adminId }: { sellerId: string; adminId: string }) {
    const now = new Date();
    const updated = await SellerModel.updateById(sellerId, {
      is_suspended: isSqlProvider() ? toDbBoolean(false) : false,
      suspended_reason: null,
      suspended_at: null,
      updated_at: now.toISOString(),
    });

    await Promise.all([
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: sellerId,
        title: 'Toko Diaktifkan Kembali',
        message: 'Status suspensi toko Anda telah dicabut oleh Admin. Toko kembali aktif melayani pembeli.',
        category: 'moderation',
        linkUrl: '/seller/dashboard',
      }),
      NotificationModel.logAdminAudit({
        adminId,
        action: 'seller.restore',
        targetType: 'seller',
        targetId: sellerId,
        details: {},
      }),
    ]).catch(() => {});

    return updated;
  }

  static async listAdminCsChats() {
    if (!isSqlProvider()) {
      const { data: chats, error } = await supabase
        .from('chats')
        .select('*')
        .eq('type', 'admin')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const userIds = [...new Set((chats || []).map((c: any) => c.user_id).filter(Boolean))];
      const users = userIds.length
        ? (await supabase.from('users').select('id, username, email, avatar').in('id', userIds)).data || []
        : [];
      const uMap = new Map(users.map((u: any) => [u.id, u]));
      return (chats || []).map((c: any) => ({ ...c, user: uMap.get(c.user_id) || null }));
    }

    return getKnex()('chats as c')
      .leftJoin('users as u', 'c.user_id', 'u.id')
      .where('c.type', 'admin')
      .select('c.*', 'u.username as buyer_username', 'u.email as buyer_email', 'u.avatar as buyer_avatar')
      .orderBy('c.created_at', 'desc');
  }

  static async getAdminChatMessages(chatId: string) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('messages').where({ chat_id: chatId }).orderBy('created_at', 'asc');
  }

  static async sendAdminChatMessage({
    chatId,
    adminId,
    body,
  }: {
    chatId: string;
    adminId: string;
    body: string;
  }) {
    const now = new Date();
    const payload = {
      id: generateUuid(),
      chat_id: chatId,
      sender_type: 'admin',
      sender_id: adminId,
      type: 'text',
      body,
      created_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    if (!isSqlProvider()) {
      await supabase.from('chats').update({ admin_id: adminId }).eq('id', chatId);
      const { data, error } = await supabase.from('messages').insert([payload]).select('*').single();
      if (error) throw error;
      return data;
    }

    const db = getKnex();
    await db('chats').where({ id: chatId }).update({ admin_id: adminId });
    return insertAndReturn(db, 'messages', payload);
  }
}

module.exports = KycAuditModel;
