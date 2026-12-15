const supabase = require('../config/supabase');
const { getKnex, isSqlProvider } = require('../database/provider');
const {
  generateUuid,
  insertAndReturn,
  parseJson,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');
const EscrowLedgerModel = require('./EscrowLedgerModel');
const NotificationModel = require('./NotificationModel');
const OrderModel = require('./OrderModel');
const disputeHub = require('../services/disputeHub');

function normalizeDispute(row: any) {
  if (!row) return null;
  return {
    ...row,
    evidence_urls: parseJson(row.evidence_urls, []),
    seller_evidence_urls: parseJson(row.seller_evidence_urls, []),
  };
}

class DisputeModel {
  static async listMessages(disputeId: string) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('dispute_messages')
        .select('*')
        .eq('dispute_id', disputeId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return getKnex()('dispute_messages')
      .where({ dispute_id: disputeId })
      .orderBy('created_at', 'asc');
  }

  static async findById(disputeId: string) {
    let dispute: any = null;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .select('*')
        .eq('id', disputeId)
        .maybeSingle();
      if (error) throw error;
      dispute = normalizeDispute(data);
    } else {
      const row = await getKnex()('disputes').where({ id: disputeId }).first();
      dispute = normalizeDispute(row);
    }
    if (!dispute) return null;

    const [messages, order] = await Promise.all([
      this.listMessages(dispute.id),
      OrderModel.findById(dispute.order_id, { includeRelations: true }).catch(() => null),
    ]);

    return {
      ...dispute,
      messages,
      order: order
        ? {
            id: order.id,
            status: order.status,
            payment_method: order.payment_method,
            payment_status: order.payment_status,
            total_price: order.total_price,
            escrow_status: order.escrow_status,
            buyer: order.buyer || null,
            seller: order.seller || null,
          }
        : null,
    };
  }

  static async listByBuyer(buyerId: string) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .select('*')
        .eq('buyer_id', buyerId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(normalizeDispute);
    }
    const rows = await getKnex()('disputes')
      .where({ buyer_id: buyerId })
      .orderBy('created_at', 'desc');
    return rows.map(normalizeDispute);
  }

  static async listBySeller(sellerId: string) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .select('*')
        .eq('seller_id', sellerId)
        .order('created_at', 'false');
      if (error) throw error;
      return (data || []).map(normalizeDispute);
    }
    const rows = await getKnex()('disputes')
      .where({ seller_id: sellerId })
      .orderBy('created_at', 'desc');
    return rows.map(normalizeDispute);
  }

  static async listAll({ status }: { status?: string } = {}) {
    if (!isSqlProvider()) {
      let query = supabase.from('disputes').select('*').order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);
      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map(normalizeDispute);
    }
    let query = getKnex()('disputes').select('*').orderBy('created_at', 'desc');
    if (status) query = query.where({ status });
    const rows = await query;
    return rows.map(normalizeDispute);
  }

  static async addMessage({
    disputeId,
    senderRole,
    senderId,
    body,
    attachmentUrl = null,
  }: {
    disputeId: string;
    senderRole: 'buyer' | 'seller' | 'admin' | 'system';
    senderId?: string | null;
    body: string;
    attachmentUrl?: string | null;
  }) {
    const now = new Date();
    let inserted: any = null;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('dispute_messages')
        .insert([
          {
            id: generateUuid(),
            dispute_id: disputeId,
            sender_role: senderRole,
            sender_id: senderId || null,
            body,
            attachment_url: attachmentUrl,
            created_at: now.toISOString(),
          },
        ])
        .select('*')
        .single();
      if (error) throw error;
      inserted = data;
    } else {
      inserted = await insertAndReturn(getKnex(), 'dispute_messages', {
        dispute_id: disputeId,
        sender_role: senderRole,
        sender_id: senderId || null,
        body,
        attachment_url: attachmentUrl,
        created_at: toDbTimestamp(now),
      });
    }

    disputeHub.broadcast(disputeId, {
      action: 'new_dispute_message',
      dispute_id: disputeId,
      message: inserted,
    });
    return inserted;
  }

  static async createDispute({
    orderId,
    buyerId,
    reasonCategory,
    description,
    evidenceUrls = [],
  }: {
    orderId: string;
    buyerId: string;
    reasonCategory: string;
    description: string;
    evidenceUrls?: string[];
  }) {
    const order = await OrderModel.findById(orderId);
    if (!order) throw Object.assign(new Error('Order tidak ditemukan'), { status: 404 });
    if (String(order.user_id) !== String(buyerId)) {
      throw Object.assign(new Error('Anda tidak berhak mengajukan komplain untuk order ini'), { status: 403 });
    }
    if (order.status === 'dibatalkan') {
      throw Object.assign(new Error('Order yang sudah dibatalkan tidak bisa diajukan dispute'), { status: 400 });
    }

    // Check existing open dispute
    if (!isSqlProvider()) {
      const { data: existing } = await supabase
        .from('disputes')
        .select('id, status')
        .eq('order_id', orderId)
        .in('status', ['open', 'seller_responded', 'in_mediation'])
        .maybeSingle();
      if (existing) {
        throw Object.assign(new Error('Dispute aktif untuk order ini sudah ada'), { status: 409 });
      }
    } else {
      const existing = await getKnex()('disputes')
        .where({ order_id: orderId })
        .whereIn('status', ['open', 'seller_responded', 'in_mediation'])
        .first();
      if (existing) {
        throw Object.assign(new Error('Dispute aktif untuk order ini sudah ada'), { status: 409 });
      }
    }

    const disputeId = generateUuid();
    const now = new Date();
    let created: any = null;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .insert([
          {
            id: disputeId,
            order_id: orderId,
            buyer_id: buyerId,
            seller_id: order.seller_id,
            reason_category: reasonCategory,
            description,
            evidence_urls: evidenceUrls,
            status: 'open',
            created_at: now.toISOString(),
            updated_at: now.toISOString(),
          },
        ])
        .select('*')
        .single();
      if (error) throw error;
      created = normalizeDispute(data);
    } else {
      const row = await insertAndReturn(getKnex(), 'disputes', {
        id: disputeId,
        order_id: orderId,
        buyer_id: buyerId,
        seller_id: order.seller_id,
        reason_category: reasonCategory,
        description,
        evidence_urls: toDbJson(evidenceUrls),
        status: 'open',
        created_at: toDbTimestamp(now),
        updated_at: toDbTimestamp(now),
      });
      created = normalizeDispute(row);
    }

    await EscrowLedgerModel.freezeEscrowForDispute(orderId, `Dispute #${disputeId.slice(0, 8)}: ${reasonCategory}`).catch(() => null);
    await OrderModel.updateById(orderId, {
      escrow_status: 'frozen',
      refund_requested: true,
    });

    await this.addMessage({
      disputeId,
      senderRole: 'system',
      senderId: null,
      body: `Dispute dibuka oleh pembeli (${reasonCategory}). Dana escrow otomatis dibekukan sampai mediasi selesai.`,
    });

    if (order.seller_id) {
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: order.seller_id,
        title: 'Komplain / Dispute Baru Diajukan',
        message: `Pembeli mengajukan komplain untuk order #${orderId.slice(0, 8)}. Dana escrow dibekukan sementara. Harap beri tanggapan.`,
        category: 'dispute',
        linkUrl: `/seller/disputes`,
        metadata: { dispute_id: disputeId, order_id: orderId },
      }).catch(() => {});
    }

    return created;
  }

  static async sellerRespond({
    disputeId,
    sellerId,
    decision,
    sellerResponse,
    proposedRefundAmount,
    sellerEvidenceUrls = [],
  }: {
    disputeId: string;
    sellerId: string;
    decision: 'accept_full_refund' | 'propose_partial_refund' | 'reject_and_appeal';
    sellerResponse: string;
    proposedRefundAmount?: number;
    sellerEvidenceUrls?: string[];
  }) {
    const dispute = await this.findById(disputeId);
    if (!dispute) throw Object.assign(new Error('Dispute tidak ditemukan'), { status: 404 });
    if (String(dispute.seller_id) !== String(sellerId)) {
      throw Object.assign(new Error('Anda tidak berhak merespon dispute ini'), { status: 403 });
    }
    if (String(dispute.status).startsWith('resolved_')) {
      throw Object.assign(new Error('Dispute sudah ditutup'), { status: 400 });
    }

    const now = new Date();
    if (decision === 'accept_full_refund') {
      const orderTotal = Number(dispute.order?.total_price || 0);
      await EscrowLedgerModel.refundEscrowToBuyer(dispute.order_id, orderTotal).catch(() => null);

      await OrderModel.updateById(dispute.order_id, {
        status: 'dibatalkan',
        escrow_status: 'refunded',
        refund_status: 'completed',
        refunded_at: now.toISOString(),
        refund_requested: false,
      });

      const updates = {
        status: 'resolved_refund_buyer',
        seller_response: sellerResponse,
        seller_evidence_urls: isSqlProvider() ? toDbJson(sellerEvidenceUrls) : sellerEvidenceUrls,
        resolution_type: 'full_refund',
        resolution_amount: orderTotal,
        resolution_notes: 'Seller menerima komplain dan menyetujui refund penuh.',
        resolved_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
        updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      };

      let updated: any;
      if (!isSqlProvider()) {
        const { data, error } = await supabase
          .from('disputes')
          .update(updates)
          .eq('id', disputeId)
          .select('*')
          .single();
        if (error) throw error;
        updated = normalizeDispute(data);
      } else {
        updated = normalizeDispute(await updateAndReturn(getKnex(), 'disputes', { id: disputeId }, updates));
      }

      await this.addMessage({
        disputeId,
        senderRole: 'system',
        body: `Seller menyetujui refund penuh Rp ${orderTotal.toLocaleString('id-ID')}. Dana dikembalikan ke saldo pembeli.`,
      });

      NotificationModel.create({
        recipientType: 'buyer',
        recipientId: dispute.buyer_id,
        title: 'Dispute Disetujui Seller — Refund Diproses',
        message: `Seller menyetujui komplain #${dispute.order_id.slice(0, 8)}. Refund Rp ${orderTotal.toLocaleString('id-ID')} sudah masuk ke saldo Anda.`,
        category: 'dispute',
        linkUrl: `/disputes`,
        metadata: { dispute_id: disputeId },
      }).catch(() => {});

      disputeHub.broadcast(disputeId, { action: 'dispute_updated', dispute: updated });
      return updated;
    }

    const nextStatus = decision === 'reject_and_appeal' ? 'in_mediation' : 'seller_responded';
    const updates = {
      status: nextStatus,
      seller_response: sellerResponse,
      seller_evidence_urls: isSqlProvider() ? toDbJson(sellerEvidenceUrls) : sellerEvidenceUrls,
      resolution_amount: proposedRefundAmount != null ? Number(proposedRefundAmount) : dispute.resolution_amount,
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    let updated: any;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .update(updates)
        .eq('id', disputeId)
        .select('*')
        .single();
      if (error) throw error;
      updated = normalizeDispute(data);
    } else {
      updated = normalizeDispute(await updateAndReturn(getKnex(), 'disputes', { id: disputeId }, updates));
    }

    const label =
      decision === 'propose_partial_refund'
        ? `mengusulkan refund sebagian Rp ${Number(proposedRefundAmount || 0).toLocaleString('id-ID')}`
        : 'mengajukan banding ke Admin Mediator';

    await this.addMessage({
      disputeId,
      senderRole: 'seller',
      senderId: sellerId,
      body: `[Respon Seller: ${label}] ${sellerResponse}`,
    });

    NotificationModel.create({
      recipientType: 'buyer',
      recipientId: dispute.buyer_id,
      title: 'Seller Merespon Dispute Anda',
      message: `Seller telah ${label} pada order #${dispute.order_id.slice(0, 8)}.`,
      category: 'dispute',
      linkUrl: `/disputes`,
      metadata: { dispute_id: disputeId },
    }).catch(() => {});

    disputeHub.broadcast(disputeId, { action: 'dispute_updated', dispute: updated });
    return updated;
  }

  static async adminResolve({
    disputeId,
    adminId,
    resolutionType,
    refundAmount,
    resolutionNotes,
  }: {
    disputeId: string;
    adminId: string;
    resolutionType: 'full_refund' | 'partial_refund' | 'release_seller';
    refundAmount?: number;
    resolutionNotes: string;
  }) {
    const dispute = await this.findById(disputeId);
    if (!dispute) throw Object.assign(new Error('Dispute tidak ditemukan'), { status: 404 });

    const now = new Date();
    const orderTotal = Number(dispute.order?.total_price || 0);
    let finalRefund = 0;
    let disputeStatus = 'resolved_release_seller';

    if (resolutionType === 'full_refund') {
      finalRefund = orderTotal;
      disputeStatus = 'resolved_refund_buyer';
      await EscrowLedgerModel.refundEscrowToBuyer(dispute.order_id, finalRefund).catch(() => null);
      await OrderModel.updateById(dispute.order_id, {
        status: 'dibatalkan',
        escrow_status: 'refunded',
        refund_status: 'completed',
        refunded_at: now.toISOString(),
        refund_requested: false,
      });
    } else if (resolutionType === 'partial_refund') {
      finalRefund = Math.max(0, Math.min(orderTotal, Number(refundAmount || Math.round(orderTotal / 2))));
      disputeStatus = 'resolved_partial_refund';
      await EscrowLedgerModel.refundEscrowToBuyer(dispute.order_id, finalRefund).catch(() => null);
      await OrderModel.updateById(dispute.order_id, {
        status: 'diterima oleh pembeli',
        escrow_status: 'partial_refunded',
        refund_status: 'completed',
        refunded_at: now.toISOString(),
        refund_requested: false,
      });
    } else {
      await EscrowLedgerModel.releaseEscrowToSeller(dispute.order_id, {
        forceReleaseFromFrozen: true,
      }).catch(() => null);
      await OrderModel.updateById(dispute.order_id, {
        status: 'diterima oleh pembeli',
        escrow_status: 'released',
        refund_requested: false,
      });
    }

    const updates = {
      status: disputeStatus,
      resolution_type: resolutionType,
      resolution_amount: finalRefund,
      resolution_notes: resolutionNotes,
      resolved_by_admin_id: adminId,
      resolved_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
      updated_at: isSqlProvider() ? toDbTimestamp(now) : now.toISOString(),
    };

    let updated: any;
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('disputes')
        .update(updates)
        .eq('id', disputeId)
        .select('*')
        .single();
      if (error) throw error;
      updated = normalizeDispute(data);
    } else {
      updated = normalizeDispute(await updateAndReturn(getKnex(), 'disputes', { id: disputeId }, updates));
    }

    await this.addMessage({
      disputeId,
      senderRole: 'admin',
      senderId: adminId,
      body: `[Keputusan Admin: ${resolutionType}] ${resolutionNotes}`,
    });

    await Promise.all([
      NotificationModel.create({
        recipientType: 'buyer',
        recipientId: dispute.buyer_id,
        title: 'Keputusan Mediasi Dispute Selesai',
        message: `Admin memutuskan '${resolutionType}' untuk dispute order #${dispute.order_id.slice(0, 8)}: ${resolutionNotes}`,
        category: 'dispute',
        linkUrl: '/disputes',
        metadata: { dispute_id: disputeId, resolution_type: resolutionType },
      }),
      NotificationModel.create({
        recipientType: 'seller',
        recipientId: dispute.seller_id,
        title: 'Keputusan Mediasi Dispute Selesai',
        message: `Admin memutuskan '${resolutionType}' untuk dispute order #${dispute.order_id.slice(0, 8)}: ${resolutionNotes}`,
        category: 'dispute',
        linkUrl: '/seller/disputes',
        metadata: { dispute_id: disputeId, resolution_type: resolutionType },
      }),
      NotificationModel.logAdminAudit({
        adminId,
        action: `dispute.resolve.${resolutionType}`,
        targetType: 'dispute',
        targetId: disputeId,
        details: { order_id: dispute.order_id, resolution_amount: finalRefund, notes: resolutionNotes },
      }),
    ]).catch(() => {});

    disputeHub.broadcast(disputeId, { action: 'dispute_updated', dispute: updated });
    return updated;
  }
}

module.exports = DisputeModel;
