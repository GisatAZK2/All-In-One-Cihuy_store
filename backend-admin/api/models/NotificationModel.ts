const supabase = require('../config/supabase');
const { getKnex, getProviderName } = require('../database/provider');
const {
  fromDbBoolean,
  insertAndReturn,
  parseJson,
  toDbBoolean,
  toDbJson,
  toDbTimestamp,
  updateAndReturn,
} = require('../database/sqlUtils');

function normalizeNotification(row) {
  if (!row) return null;
  return {
    ...row,
    is_read: fromDbBoolean(row.is_read),
    metadata: parseJson(row.metadata, row.metadata || {}),
  };
}

class NotificationModel {
  static async create({
    recipientType,
    recipientId,
    title,
    message,
    category = 'system',
    linkUrl = null,
    metadata = {},
  }) {
    if (!recipientType || !recipientId || !title || !message) return null;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          recipient_type: recipientType,
          recipient_id: String(recipientId),
          title,
          message,
          category,
          link_url: linkUrl,
          is_read: false,
          metadata,
        })
        .select()
        .single();
      if (error) throw error;
      return normalizeNotification(data);
    }

    const row = await insertAndReturn(getKnex(), 'notifications', {
      recipient_type: recipientType,
      recipient_id: String(recipientId),
      title,
      message,
      category,
      link_url: linkUrl,
      is_read: toDbBoolean(false),
      metadata: toDbJson(metadata),
      created_at: toDbTimestamp(new Date()),
    });
    return normalizeNotification(row);
  }

  static async listForRecipient(recipientType, recipientId, optsOrLimit: any = {}) {
    const opts = typeof optsOrLimit === 'number' ? { limit: optsOrLimit } : (optsOrLimit || {});
    const limit = Number(opts.limit || 30);
    const unreadOnly = Boolean(opts.unreadOnly);
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('notifications')
        .select('*')
        .eq('recipient_type', recipientType)
        .eq('recipient_id', String(recipientId))
        .order('created_at', { ascending: false })
        .limit(limit);
      if (unreadOnly) q = q.eq('is_read', false);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map(normalizeNotification);
    }

    let qb = getKnex()('notifications')
      .where({ recipient_type: recipientType, recipient_id: String(recipientId) })
      .orderBy('created_at', 'desc')
      .limit(limit);
    if (unreadOnly) qb = qb.where({ is_read: toDbBoolean(false) });
    return (await qb).map(normalizeNotification);
  }

  static async markAsRead(id, recipientType, recipientId) {
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('recipient_type', recipientType)
        .eq('recipient_id', String(recipientId))
        .select()
        .maybeSingle();
      if (error) throw error;
      return normalizeNotification(data);
    }
    return normalizeNotification(
      await updateAndReturn(
        getKnex(),
        'notifications',
        { id, recipient_type: recipientType, recipient_id: String(recipientId) },
        { is_read: toDbBoolean(true) }
      )
    );
  }

  static async markAllAsRead(recipientType, recipientId) {
    if (getProviderName() === 'supabase') {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_type', recipientType)
        .eq('recipient_id', String(recipientId))
        .eq('is_read', false);
      if (error) throw error;
      return { success: true };
    }
    await getKnex()('notifications')
      .where({ recipient_type: recipientType, recipient_id: String(recipientId) })
      .update({ is_read: toDbBoolean(true) });
    return { success: true };
  }

  static async logAdminAudit({
    adminId,
    adminEmail = null,
    action,
    targetType,
    targetId = null,
    summary = '',
    metadata = {},
    ipAddress = null,
  }) {
    if (!adminId || !action || !targetType) return null;
    if (getProviderName() === 'supabase') {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .insert({
          admin_id: String(adminId),
          admin_email: adminEmail,
          action,
          target_type: targetType,
          target_id: targetId ? String(targetId) : null,
          summary,
          metadata,
          ip_address: ipAddress,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    }

    return insertAndReturn(getKnex(), 'admin_audit_logs', {
      admin_id: String(adminId),
      admin_email: adminEmail,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      summary,
      metadata: toDbJson(metadata),
      ip_address: ipAddress,
      created_at: toDbTimestamp(new Date()),
    });
  }

  static async listAdminAuditLogs({ limit = 100, action = null } = {}) {
    if (getProviderName() === 'supabase') {
      let q = supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (action) q = q.eq('action', action);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }

    let qb = getKnex()('admin_audit_logs').orderBy('created_at', 'desc').limit(limit);
    if (action) qb = qb.where({ action });
    return qb;
  }
}

module.exports = NotificationModel;
