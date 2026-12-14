const { Client } = require('pg');
const supabase = require('../config/supabase');
const { getKnex, getProviderName, isSqlProvider } = require('../database/provider');
const {
  fromDbBoolean,
  generateUuid,
  insertAndReturn,
  parseJson,
  runTransaction,
  toDbJson,
  toDbTimestamp,
} = require('../database/sqlUtils');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function serializeChat(row) {
  if (!row) return null;
  const chat: Record<string, any> = {
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    created_at: row.created_at,
  };
  for (const key of ['seller_id', 'admin_id', 'queue_number', 'username', 'avatar', 'store_name']) {
    if (row[key] != null) chat[key] = row[key];
  }
  const storeImage = row.store_image_url ?? row.store_image;
  if (storeImage != null) chat.store_image_url = storeImage;
  return chat;
}

function serializeMessage(row) {
  if (!row) return null;
  const message: Record<string, any> = {
    id: row.id,
    chat_id: row.chat_id,
    sender_type: row.sender_type,
    sender_id: row.sender_id,
    body: row.body,
    type: row.type,
    created_at: row.created_at,
  };
  const parsedMeta = parseJson(row.meta, row.meta);
  if (parsedMeta != null) message.meta = parsedMeta;
  return message;
}

class ChatModel {
  static async resolvePrincipalByUserId(userId, isSellerSurface) {
    if (!UUID_RE.test(String(userId || ''))) return null;

    if (!isSqlProvider()) {
      const { data: user, error: userErr } = await supabase
        .from('users')
        .select('id, email, verified')
        .eq('id', userId)
        .maybeSingle();
      if (userErr) throw userErr;
      if (!user || !user.verified) return null;
      if (!isSellerSurface) return { type: 'user', id: user.id };

      const { data: seller, error: sellerErr } = await supabase
        .from('sellers')
        .select('id, email')
        .ilike('email', user.email)
        .maybeSingle();
      if (sellerErr) throw sellerErr;
      if (!seller || seller.email?.toLowerCase() !== user.email?.toLowerCase()) return null;
      return { type: 'seller', id: seller.id };
    }

    const db = getKnex();
    const user = await db('users').select('id', 'email', 'verified').where({ id: userId }).first();
    if (!user || !fromDbBoolean(user.verified)) return null;
    if (!isSellerSurface) return { type: 'user', id: user.id };
    const seller = await db('sellers').select('id', 'email').whereRaw('LOWER(email) = LOWER(?)', [user.email]).first();
    if (!seller) return null;
    return { type: 'seller', id: seller.id };
  }

  static async findChatById(chatId, tx = null) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('chats')
        .select('id, user_id, seller_id, type')
        .eq('id', chatId)
        .maybeSingle();
      if (error) throw error;
      return data || null;
    }
    const db = tx || getKnex();
    return (await db('chats').select('id', 'user_id', 'seller_id', 'type').where({ id: chatId }).first()) || null;
  }

  static async listChatsForPrincipal(principal) {
    if (!isSqlProvider()) {
      const filterCol = principal.type === 'user' ? 'user_id' : 'seller_id';
      const { data: chats, error } = await supabase
        .from('chats')
        .select('id, user_id, seller_id, admin_id, type, queue_number, created_at')
        .eq(filterCol, principal.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (!chats?.length) return [];

      if (principal.type === 'user') {
        const sellerIds = [...new Set<any>(chats.map((c) => c.seller_id).filter(Boolean))];
        const { data: sellers } = sellerIds.length
          ? await supabase.from('sellers').select('id, store_name, store_image_url').in('id', sellerIds)
          : { data: [] };
        const sMap = new Map<any, any>((sellers || []).map((s) => [s.id, s]));
        return chats.map((c) => {
          const s = sMap.get(c.seller_id);
          return serializeChat({ ...c, store_name: s?.store_name, store_image_url: s?.store_image_url });
        });
      }

      const userIds = [...new Set<any>(chats.map((c) => c.user_id).filter(Boolean))];
      const { data: users } = userIds.length
        ? await supabase.from('users').select('id, username, avatar').in('id', userIds)
        : { data: [] };
      const uMap = new Map<any, any>((users || []).map((u) => [u.id, u]));
      return chats.map((c) => {
        const u = uMap.get(c.user_id);
        return serializeChat({ ...c, username: u?.username, avatar: u?.avatar });
      });
    }

    const db = getKnex();
    if (principal.type === 'user') {
      const rows = await db('chats as c')
        .leftJoin('sellers as s', 'c.seller_id', 's.id')
        .where('c.user_id', principal.id)
        .select('c.id', 'c.user_id', 'c.seller_id', 'c.admin_id', 'c.type', 'c.queue_number', 'c.created_at', 's.store_name', 's.store_image_url')
        .orderBy('c.created_at', 'desc');
      return rows.map(serializeChat);
    }

    const rows = await db('chats as c')
      .leftJoin('users as u', 'c.user_id', 'u.id')
      .where('c.seller_id', principal.id)
      .select('c.id', 'c.user_id', 'c.seller_id', 'c.admin_id', 'c.type', 'c.queue_number', 'c.created_at', 'u.username', 'u.avatar')
      .orderBy('c.created_at', 'desc');
    return rows.map(serializeChat);
  }

  static async createAdminChat(userId) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('chats')
        .insert([{ id: generateUuid(), user_id: userId, type: 'admin', created_at: new Date().toISOString() }])
        .select('id, user_id, seller_id, admin_id, type, queue_number, created_at')
        .single();
      if (error) throw error;
      return serializeChat(data);
    }
    const row = await insertAndReturn(getKnex(), 'chats', {
      user_id: userId,
      type: 'admin',
      created_at: toDbTimestamp(new Date()),
    });
    return serializeChat(row);
  }

  static async enrichMessages(messages, executor = null) {
    if (!messages.length) return [];
    const idsByType = new Map<any, any>();
    for (const msg of messages) {
      if (!['product', 'variant', 'order', 'sticker'].includes(msg.type)) continue;
      if (!UUID_RE.test(String(msg.body || ''))) continue;
      if (!idsByType.has(msg.type)) idsByType.set(msg.type, new Set<any>());
      idsByType.get(msg.type).add(msg.body);
    }

    const metadata = new Map<any, any>();
    if (!isSqlProvider()) {
      const lookups = [];
      for (const [type, values] of idsByType) {
        const ids = [...values];
        if (type === 'product') {
          lookups.push(
            supabase
              .from('products')
              .select('id, product_name, product_price, product_image_url')
              .in('id', ids)
              .then(({ data }) => [type, data || []])
          );
        } else if (type === 'variant') {
          lookups.push(
            supabase
              .from('product_variants')
              .select('id, variant_name, variant_price, variant_image_url, product_id')
              .in('id', ids)
              .then(({ data }) => [type, data || []])
          );
        } else if (type === 'sticker') {
          lookups.push(
            supabase
              .from('stickers')
              .select('id, name, image_url')
              .in('id', ids)
              .then(({ data }) => [
                type,
                (data || []).map((r) => ({ id: r.id, sticker_name: r.name, sticker_image_url: r.image_url })),
              ])
          );
        } else if (type === 'order') {
          lookups.push(
            Promise.all([
              supabase
                .from('orders')
                .select('id, user_id, seller_id, total_price, delivery_fee, status, created_at, buyer_address, seller_address')
                .in('id', ids),
              supabase.from('order_items').select('order_id, product_id, variant_id, quantity, created_at').in('order_id', ids),
              supabase.from('order_details_items').select('order_id, product_id, variant_id, product_name, product_image_url, variant_name, variant_image_url').in('order_id', ids),
            ]).then(([ordRes, oiRes, detRes]) => {
              const rows = [];
              const oMap = new Map<any, any>((ordRes.data || []).map((o) => [o.id, o]));
              const items = oiRes.data || [];
              const details = detRes.data || [];
              for (const oid of ids) {
                const ord = oMap.get(oid);
                if (!ord) continue;
                const ordItems = items.filter((i) => i.order_id === oid);
                if (!ordItems.length) {
                  rows.push(ord);
                  continue;
                }
                for (const oi of ordItems) {
                  const det = details.find(
                    (d) =>
                      d.order_id === oid &&
                      d.product_id === oi.product_id &&
                      (d.variant_id || null) === (oi.variant_id || null)
                  );
                  rows.push({
                    ...ord,
                    product_name: det?.product_name,
                    product_image_url: det?.product_image_url,
                    variant_name: det?.variant_name,
                    variant_image_url: det?.variant_image_url,
                    quantity: oi.quantity,
                  });
                }
              }
              return [type, this.groupOrderRows(rows)];
            })
          );
        }
      }
      for (const [type, rows] of await Promise.all(lookups)) {
        metadata.set(type, new Map<any, any>(rows.map((r) => [r.id, r])));
      }
    } else {
      const db = executor || getKnex();
      const lookups = [];
      for (const [type, values] of idsByType) {
        const ids = [...values];
        if (type === 'product') {
          lookups.push(
            db('products').select('id', 'product_name', 'product_price', 'product_image_url').whereIn('id', ids)
              .then((rows) => [type, rows])
          );
        } else if (type === 'variant') {
          lookups.push(
            db('product_variants').select('id', 'variant_name', 'variant_price', 'variant_image_url', 'product_id').whereIn('id', ids)
              .then((rows) => [type, rows])
          );
        } else if (type === 'sticker') {
          lookups.push(
            db('stickers').select('id', 'name', 'image_url').whereIn('id', ids)
              .then((rows) => [type, rows.map((r) => ({ id: r.id, sticker_name: r.name, sticker_image_url: r.image_url }))])
          );
        } else if (type === 'order') {
          lookups.push(
            db('orders as o')
              .leftJoin('order_items as i', 'i.order_id', 'o.id')
              .leftJoin('order_details_items as d', function joinDetail() {
                this.on('d.order_id', '=', 'o.id')
                  .andOn('d.product_id', '=', 'i.product_id')
                  .andOn((b) => {
                    b.on('d.variant_id', '=', 'i.variant_id').orOn((n) => n.onNull('d.variant_id').andOnNull('i.variant_id'));
                  });
              })
              .whereIn('o.id', ids)
              .select(
                'o.id', 'o.user_id', 'o.seller_id', 'o.total_price', 'o.delivery_fee', 'o.status', 'o.created_at', 'o.buyer_address', 'o.seller_address',
                'd.product_name', 'd.product_image_url', 'd.variant_name', 'd.variant_image_url', 'i.quantity'
              )
              .orderBy('o.id', 'asc')
              .orderBy('i.created_at', 'asc')
              .then((rows) => [type, this.groupOrderRows(rows)])
          );
        }
      }
      for (const [type, rows] of await Promise.all(lookups)) {
        metadata.set(type, new Map<any, any>(rows.map((r) => [r.id, r])));
      }
    }

    return messages.map((msg) => {
      if (msg.type === 'image') return { ...msg, meta: { url: msg.body } };
      const meta = metadata.get(msg.type)?.get(msg.body);
      return meta ? { ...msg, meta } : msg;
    });
  }

  static groupOrderRows(rows) {
    const orders = new Map<any, any>();
    for (const row of rows) {
      let order = orders.get(row.id);
      if (!order) {
        order = {
          id: row.id,
          user_id: row.user_id,
          seller_id: row.seller_id,
          total_price: Number(row.total_price ?? 0),
          delivery_fee: Number(row.delivery_fee ?? 0),
          status: row.status,
          created_at: row.created_at,
          buyer_address: parseJson(row.buyer_address, row.buyer_address),
          seller_address: parseJson(row.seller_address, row.seller_address),
          items: [],
          item_count: 0,
          total_qty: 0,
        };
        orders.set(row.id, order);
      }
      if (row.product_name) {
        const item: Record<string, any> = {
          product_name: row.product_name,
          product_image_url: row.product_image_url,
          quantity: Number(row.quantity || 0),
        };
        if (row.variant_name != null) item.variant_name = row.variant_name;
        if (row.variant_image_url != null) item.variant_image_url = row.variant_image_url;
        order.items.push(item);
        order.item_count += 1;
        order.total_qty += item.quantity;
      }
    }
    return [...orders.values()];
  }

  static async getHistory(chatId) {
    if (!isSqlProvider()) {
      const { data, error } = await supabase
        .from('messages')
        .select('id, chat_id, sender_type, sender_id, body, type, meta, created_at')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      const enriched = await this.enrichMessages(data || []);
      return enriched.map(serializeMessage);
    }
    const db = getKnex();
    const rows = await db('messages')
      .select('id', 'chat_id', 'sender_type', 'sender_id', 'body', 'type', 'meta', 'created_at')
      .where({ chat_id: chatId })
      .orderBy('created_at', 'asc');
    const enriched = await this.enrichMessages(rows, db);
    return enriched.map(serializeMessage);
  }

  static async resolveTargetAndSendMessage({ principal, chatID, type, body, fileUploadFn = null }) {
    if (!isSqlProvider()) {
      let resolvedChatId = chatID;
      let createdChat = null;

      if (resolvedChatId) {
        const chat = await this.findChatById(resolvedChatId);
        const owns = chat && (principal.type === 'user' ? chat.user_id === principal.id : chat.seller_id === principal.id);
        if (!owns) {
          const err: any = new Error('chat not found');
          err.status = 404;
          throw err;
        }
      } else {
        let targetUserID = principal.type === 'user' ? principal.id : null;
        let targetSellerID = principal.type === 'seller' ? principal.id : null;

        if (['product', 'variant'].includes(type)) {
          if (!UUID_RE.test(body)) {
            const err: any = new Error(`invalid ${type} id`);
            err.status = 400;
            throw err;
          }
          let sellerId = null;
          if (type === 'product') {
            const { data: prod } = await supabase.from('products').select('seller_id').eq('id', body).maybeSingle();
            sellerId = prod?.seller_id || null;
          } else {
            const { data: pv } = await supabase.from('product_variants').select('product_id').eq('id', body).maybeSingle();
            if (pv?.product_id) {
              const { data: prod } = await supabase.from('products').select('seller_id').eq('id', pv.product_id).maybeSingle();
              sellerId = prod?.seller_id || null;
            }
          }
          if (!sellerId) {
            const err: any = new Error(`${type} not found`);
            err.status = 400;
            throw err;
          }
          if (principal.type === 'user') targetSellerID = sellerId;
          else if (sellerId !== principal.id) {
            const err: any = new Error('product does not belong to this seller');
            err.status = 403;
            throw err;
          }
        } else if (type === 'order') {
          if (!UUID_RE.test(body)) {
            const err: any = new Error('invalid order id');
            err.status = 400;
            throw err;
          }
          const { data: order } = await supabase.from('orders').select('user_id, seller_id').eq('id', body).maybeSingle();
          if (!order) {
            const err: any = new Error('order not found');
            err.status = 400;
            throw err;
          }
          if (principal.type === 'user') {
            if (order.user_id !== principal.id) {
              const err: any = new Error('order does not belong to this user');
              err.status = 403;
              throw err;
            }
            targetSellerID = order.seller_id;
          } else {
            if (order.seller_id !== principal.id) {
              const err: any = new Error('order does not belong to this seller');
              err.status = 403;
              throw err;
            }
            targetUserID = order.user_id;
          }
        }

        if (!targetUserID || !targetSellerID) {
          const err: any = new Error('chat_id is required for this message');
          err.status = 400;
          throw err;
        }

        const { data: existing } = await supabase
          .from('chats')
          .select('id')
          .eq('user_id', targetUserID)
          .eq('seller_id', targetSellerID)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        resolvedChatId = existing?.id;
        if (!resolvedChatId) {
          const { data: created, error: createErr } = await supabase
            .from('chats')
            .insert([
              {
                id: generateUuid(),
                user_id: targetUserID,
                seller_id: targetSellerID,
                type: 'seller',
                created_at: new Date().toISOString(),
              },
            ])
            .select('id, user_id, seller_id, admin_id, type, queue_number, created_at')
            .single();
          if (createErr) throw createErr;
          resolvedChatId = created.id;
          createdChat = serializeChat(created);
        }
      }

      const finalBody = fileUploadFn ? await fileUploadFn(resolvedChatId) : body;
      const messageID = generateUuid();
      const initialMeta = type === 'image' ? { url: finalBody } : null;
      const { data: insertedRow, error: insErr } = await supabase
        .from('messages')
        .insert([
          {
            id: messageID,
            chat_id: resolvedChatId,
            sender_type: principal.type,
            sender_id: principal.id,
            body: finalBody,
            type,
            meta: initialMeta,
            created_at: new Date().toISOString(),
          },
        ])
        .select('id, chat_id, sender_type, sender_id, body, type, meta, created_at')
        .single();
      if (insErr) throw insErr;

      const [enriched] = await this.enrichMessages([insertedRow]);
      if (enriched.meta != null && type !== 'image') {
        await supabase.from('messages').update({ meta: enriched.meta }).eq('id', messageID);
        insertedRow.meta = enriched.meta;
      }

      return { message: serializeMessage(insertedRow), createdChat };
    }

    return runTransaction(async (tx) => {
      let resolvedChatId = chatID;
      let createdChat = null;

      if (resolvedChatId) {
        const chat = await tx('chats').select('id, user_id, seller_id, type').where({ id: resolvedChatId }).first();
        const owns = chat && (principal.type === 'user' ? chat.user_id === principal.id : chat.seller_id === principal.id);
        if (!owns) {
          const err: any = new Error('chat not found');
          err.status = 404;
          throw err;
        }
      } else {
        let targetUserID = principal.type === 'user' ? principal.id : null;
        let targetSellerID = principal.type === 'seller' ? principal.id : null;

        if (['product', 'variant'].includes(type)) {
          if (!UUID_RE.test(body)) {
            const err: any = new Error(`invalid ${type} id`);
            err.status = 400;
            throw err;
          }
          const targetSeller =
            type === 'product'
              ? await tx('products as p').join('sellers as s', 'p.seller_id', 's.id').where('p.id', body).select('s.id').first()
              : await tx('product_variants as pv').join('products as p', 'pv.product_id', 'p.id').join('sellers as s', 'p.seller_id', 's.id').where('pv.id', body).select('s.id').first();
          if (!targetSeller) {
            const err: any = new Error(`${type} not found`);
            err.status = 400;
            throw err;
          }
          if (principal.type === 'user') targetSellerID = targetSeller.id;
          else if (targetSeller.id !== principal.id) {
            const err: any = new Error('product does not belong to this seller');
            err.status = 403;
            throw err;
          }
        } else if (type === 'order') {
          if (!UUID_RE.test(body)) {
            const err: any = new Error('invalid order id');
            err.status = 400;
            throw err;
          }
          const order = await tx('orders').select('user_id', 'seller_id').where({ id: body }).first();
          if (!order) {
            const err: any = new Error('order not found');
            err.status = 400;
            throw err;
          }
          if (principal.type === 'user') {
            if (order.user_id !== principal.id) {
              const err: any = new Error('order does not belong to this user');
              err.status = 403;
              throw err;
            }
            targetSellerID = order.seller_id;
          } else {
            if (order.seller_id !== principal.id) {
              const err: any = new Error('order does not belong to this seller');
              err.status = 403;
              throw err;
            }
            targetUserID = order.user_id;
          }
        }

        if (!targetUserID || !targetSellerID) {
          const err: any = new Error('chat_id is required for this message');
          err.status = 400;
          throw err;
        }

        const existing = await tx('chats').select('id').where({ user_id: targetUserID, seller_id: targetSellerID }).orderBy('created_at', 'desc').first();
        resolvedChatId = existing?.id;

        if (!resolvedChatId) {
          const created = await insertAndReturn(tx, 'chats', {
            user_id: targetUserID,
            seller_id: targetSellerID,
            type: 'seller',
            created_at: toDbTimestamp(new Date()),
          });
          resolvedChatId = created.id;
          createdChat = serializeChat(created);
        }
      }

      const finalBody = fileUploadFn ? await fileUploadFn(resolvedChatId) : body;
      const messageID = generateUuid();
      const createdAt = new Date();
      const initialMeta = type === 'image' ? toDbJson({ url: finalBody }) : null;
      const insertedRow = await insertAndReturn(tx, 'messages', {
        id: messageID,
        chat_id: resolvedChatId,
        sender_type: principal.type,
        sender_id: principal.id,
        body: finalBody,
        type,
        meta: initialMeta,
        created_at: toDbTimestamp(createdAt),
      });

      const [enriched] = await this.enrichMessages([insertedRow], tx);
      if (enriched.meta != null && type !== 'image') {
        await tx('messages').where({ id: messageID }).update({ meta: toDbJson(enriched.meta) });
        insertedRow.meta = enriched.meta;
      }

      if (getProviderName() === 'postgres') {
        try {
          await tx.raw("SELECT pg_notify('new_message', ?)", [JSON.stringify(insertedRow)]);
        } catch {
          // Ignore if pg_notify unavailable
        }
      }

      return { message: serializeMessage(insertedRow), createdChat };
    });
  }

  static async deleteChatAndGetImages(chatId, principal) {
    if (!isSqlProvider()) {
      const chat = await this.findChatById(chatId);
      const owns = chat && (principal.type === 'user' ? chat.user_id === principal.id : chat.seller_id === principal.id);
      if (!owns) return null;

      const { data: images } = await supabase.from('messages').select('body').eq('chat_id', chatId).eq('type', 'image');
      await supabase.from('messages').delete().eq('chat_id', chatId);
      await supabase.from('chats').delete().eq('id', chatId);
      return (images || []).map((r) => r.body);
    }

    return runTransaction(async (tx) => {
      const chat = await this.findChatById(chatId, tx);
      const owns = chat && (principal.type === 'user' ? chat.user_id === principal.id : chat.seller_id === principal.id);
      if (!owns) return null;
      const images = await tx('messages').select('body').where({ chat_id: chatId, type: 'image' });
      await tx('messages').where({ chat_id: chatId }).delete();
      await tx('chats').where({ id: chatId }).delete();
      return images.map((r) => r.body);
    });
  }

  static async cleanupExpiredMessages(cutoffDate) {
    if (!isSqlProvider()) {
      const { data: expired } = await supabase
        .from('messages')
        .select('id')
        .lt('created_at', cutoffDate.toISOString())
        .order('created_at', { ascending: true })
        .limit(1000);
      if (!expired?.length) return 0;
      const ids = expired.map((r) => r.id);
      await supabase.from('messages').delete().in('id', ids);
      return ids.length;
    }

    const db = getKnex();
    const expired = await db('messages')
      .select('id')
      .where('created_at', '<', toDbTimestamp(cutoffDate))
      .orderBy('created_at', 'asc')
      .limit(1000);
    if (!expired.length) return 0;
    return db('messages').whereIn('id', expired.map((r) => r.id)).delete();
  }

  static startPgListener({ onMessage, isStopping }) {
    if (getProviderName() !== 'postgres' && getProviderName() !== 'supabase') return false;
    if (!process.env.DATABASE_URL) return false;

    const loop = async () => {
      while (!isStopping()) {
        const listener = new Client({ connectionString: process.env.DATABASE_URL });
        try {
          await listener.connect();
          await listener.query('LISTEN new_message');
          listener.on('notification', (notification) => {
            if (notification.channel !== 'new_message') return;
            try {
              const message = JSON.parse(notification.payload);
              if (UUID_RE.test(message.chat_id || '')) onMessage(message);
            } catch {
              console.error('Invalid PostgreSQL chat notification payload');
            }
          });
          await new Promise((resolve) => {
            listener.once('error', resolve);
            listener.once('end', resolve);
          });
        } catch {
          if (!isStopping()) console.error('PostgreSQL chat listener disconnected; reconnecting');
        } finally {
          await listener.end().catch(() => {});
        }
        if (!isStopping()) await new Promise((resolve) => setTimeout(resolve, 5_000));
      }
    };
    loop();
    return true;
  }

  static async closePool() {}
}

module.exports = ChatModel;
