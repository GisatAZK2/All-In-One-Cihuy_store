const crypto = require('crypto');
const { URL } = require('url');
const jwt = require('jsonwebtoken');
const WebSocket = require('ws');
const ChatModel = require('../models/ChatModel');
const DisputeModel = require('../models/DisputeModel');
const ChatHub = require('../services/chatHub');
const disputeHub = require('../services/disputeHub');
const { uploadFile, removeFiles } = require('../services/storageService');

const CHAT_TYPES = new Set<any>(['text', 'product', 'variant', 'order', 'sticker', 'image']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TEXT_LENGTH = 10_000;
const BUCKET = 'chat-images';

function safeError(res, status, message) {
  return res.status(status).json({ message });
}

function ownsChat(chat, principal) {
  if (!chat || !principal) return false;
  if (principal.type === 'user') return chat.user_id === principal.id;
  return chat.seller_id === principal.id;
}

async function resolvePrincipal(req) {
  const authorization = req.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) return null;

  let decoded;
  try {
    decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return null;
  }
  if (typeof decoded.id !== 'string' || !UUID_RE.test(decoded.id)) return null;

  try {
    return await ChatModel.resolvePrincipalByUserId(decoded.id, Boolean(req.chatSurface));
  } catch (err) {
    console.error('Chat principal lookup failed:', err.message);
    return null;
  }
}

async function uploadChatImage(file, chatID) {
  const signatures = [
    { mime: 'image/png', accepted: ['image/png'], ext: 'png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
    { mime: 'image/jpeg', accepted: ['image/jpeg', 'image/jpg'], ext: 'jpg', matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { mime: 'image/webp', accepted: ['image/webp'], ext: 'webp', matches: (b) => b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
    {
      mime: 'image/gif',
      accepted: ['image/gif'],
      ext: 'gif',
      matches: (b) => {
        const hdr = b.subarray(0, 6).toString('ascii');
        return hdr === 'GIF87a' || hdr === 'GIF89a';
      },
    },
  ];
  const signature = signatures.find((item) => item.matches(file.buffer));
  if (!signature || !signature.accepted.includes((file.mimetype || '').toLowerCase())) {
    const error: any = new Error('unsupported image type');
    error.status = 400;
    throw error;
  }

  const objectKey = `${chatID}/${crypto.randomUUID()}.${signature.ext}`;
  try {
    return await uploadFile({
      bucket: BUCKET,
      filePath: objectKey,
      buffer: file.buffer,
      contentType: signature.mime,
      upsert: false,
    });
  } catch (err) {
    console.error('Chat image upload error:', err.message);
    const error: any = new Error('chat image upload failed');
    error.status = 502;
    throw error;
  }
}

function createChatController(server) {
  const hub = new ChatHub();
  (global as any).__cihuyChatHub = hub;
  const webSocketTickets = new Map<any, any>();
  let stopping = false;

  ChatModel.startPgListener({
    isStopping: () => stopping,
    onMessage: (message) => {
      hub.broadcastChat(message.chat_id, { action: 'new_message', ...message });
    },
  });

  function broadcastNewMessage(message) {
    // The message is already committed before this runs. Broadcast now so
    // connected participants receive it even when DB notifications are enabled.
    hub.broadcastChat(message.chat_id, { action: 'new_message', ...message });
  }

  const webSocketServer = new WebSocket.Server({ noServer: true, maxPayload: 64 * 1024 });
  const disputeWss = new WebSocket.Server({ noServer: true, maxPayload: 64 * 1024 });

  disputeWss.on('connection', (client: any) => {
    client.on('message', async (raw: any) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.action === 'subscribe' && UUID_RE.test(String(msg.dispute_id || ''))) {
          const dispute = await DisputeModel.findById(msg.dispute_id);
          if (!dispute) return;
          const p = client.disputePrincipal;
          const allowed =
            p.role === 'admin' ||
            (p.role === 'buyer' && String(dispute.buyer_id) === String(p.id)) ||
            (p.role === 'seller' && String(dispute.seller_id) === String(p.id));
          if (allowed) disputeHub.subscribe(dispute.id, client);
        }
      } catch {
        // Ignore malformed frame
      }
    });
    client.on('close', () => disputeHub.unsubscribeAll(client));
    client.on('error', () => disputeHub.unsubscribeAll(client));
  });

  server.on('upgrade', async (req, socket, head) => {
    const pathname = (req.url || '').split('?', 1)[0];
    if (pathname === '/ws-dispute') {
      try {
        const urlObj = new URL(req.url, 'http://localhost');
        const disputeId = urlObj.searchParams.get('dispute_id') || '';
        const bearerParam = urlObj.searchParams.get('token') || '';
        const roleHint = urlObj.searchParams.get('role') || '';
        const cookieHeader = String(req.headers.cookie || '');
        const adminCookieMatch = cookieHeader.match(/(?:^|;\s*)admin_token=([^;]+)/);
        const token = bearerParam || (adminCookieMatch ? decodeURIComponent(adminCookieMatch[1]) : '');
        if (!token) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET);
        let disputePrincipal: { role: string; id: string } | null = null;
        if (roleHint === 'admin' || decoded?.role === 'admin' || decoded?.role === 'superadmin') {
          disputePrincipal = { role: 'admin', id: decoded.id || decoded.userId };
        } else if (roleHint === 'seller') {
          const p = await ChatModel.resolvePrincipalByUserId(decoded.id, true);
          if (p?.type === 'seller') disputePrincipal = { role: 'seller', id: p.id };
        } else if (decoded?.id) {
          disputePrincipal = { role: 'buyer', id: decoded.id };
        }
        if (!disputePrincipal) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }
        disputeWss.handleUpgrade(req, socket, head, (ws: any) => {
          ws.disputePrincipal = disputePrincipal;
          ws.disputeIds = new Set();
          if (UUID_RE.test(disputeId)) {
            DisputeModel.findById(disputeId)
              .then((d: any) => {
                if (!d) return;
                const ok =
                  disputePrincipal!.role === 'admin' ||
                  (disputePrincipal!.role === 'buyer' && String(d.buyer_id) === String(disputePrincipal!.id)) ||
                  (disputePrincipal!.role === 'seller' && String(d.seller_id) === String(disputePrincipal!.id));
                if (ok) disputeHub.subscribe(d.id, ws);
              })
              .catch(() => {});
          }
          disputeWss.emit('connection', ws, req);
        });
      } catch {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
      }
      return;
    }

    const customer = pathname === '/ws-customer';
    const seller = pathname === '/ws-seller';
    if (!customer && !seller) return;

    const ticket = new URL(req.url, 'http://localhost').searchParams.get('ticket');
    const ticketData = ticket ? webSocketTickets.get(ticket) : null;
    if (ticket) webSocketTickets.delete(ticket);
    const expectedType = customer ? 'user' : 'seller';
    if (!ticketData || ticketData.expiresAt < Date.now() || ticketData.principal.type !== expectedType) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    webSocketServer.handleUpgrade(req, socket, head, (client) => {
      client.principal = ticketData.principal;
      client.chatIDs = new Set<any>();
      hub.clients.add(client);
      webSocketServer.emit('connection', client, req);
    });
  });

  webSocketServer.on('connection', (client) => {
    client.on('message', async (rawMessage) => {
      let payload;
      try {
        payload = JSON.parse(rawMessage.toString());
      } catch {
        return;
      }

      const action = typeof payload.action === 'string' ? payload.action.toLowerCase() : '';
      const chatID = typeof payload.chat_id === 'string' && UUID_RE.test(payload.chat_id) ? payload.chat_id : null;
      if (!chatID || !['subscribe', 'history', 'send'].includes(action)) return;

      try {
        const chat = await ChatModel.findChatById(chatID);
        if (!ownsChat(chat, client.principal)) return;

        if (action === 'subscribe') {
          hub.add(client, chatID);
          return;
        }
        if (action === 'history') {
          const history = await ChatModel.getHistory(chatID);
          hub.send(client, { action: 'history', chat_id: chatID, messages: history });
          return;
        }

        const type = typeof payload.type === 'string' ? payload.type : 'text';
        const body = typeof payload.body === 'string' ? payload.body : '';
        if (!CHAT_TYPES.has(type) || type === 'image' || !body || body.length > MAX_TEXT_LENGTH) return;

        const { message } = await ChatModel.resolveTargetAndSendMessage({
          principal: client.principal,
          chatID,
          type,
          body,
        });
        broadcastNewMessage(message);
      } catch (error) {
        console.error('Chat WebSocket action failed:', error.code || error.message);
      }
    });

    client.on('close', () => hub.remove(client));
    client.on('error', () => hub.remove(client));
  });

  let cleanupTimer;
  async function runCleanup() {
    try {
      const cutoff = new Date();
      cutoff.setMonth(cutoff.getMonth() - 4);
      while (!stopping) {
        const deleted = await ChatModel.cleanupExpiredMessages(cutoff);
        if (!deleted) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    } catch (error) {
      console.error('Scheduled chat cleanup failed:', error.code || error.message);
    } finally {
      if (!stopping) {
        cleanupTimer = setTimeout(runCleanup, 6 * 60 * 60 * 1000);
        cleanupTimer.unref();
      }
    }
  }
  cleanupTimer = setTimeout(runCleanup, 60 * 1000);
  cleanupTimer.unref();

  server.once('close', () => {
    stopping = true;
    clearTimeout(cleanupTimer);
    webSocketServer.clients.forEach((client) => client.close(1001, 'server shutdown'));
    ChatModel.closePool().catch(() => {});
  });

  return {
    health(_req, res) {
      return res.json({ status: 'healthy', time: new Date().toISOString() });
    },

    async issueWsTicket(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal) return safeError(res, 401, 'valid bearer token required');

      const now = Date.now();
      for (const [ticket, value] of webSocketTickets) {
        if (value.expiresAt <= now) webSocketTickets.delete(ticket);
      }
      const ticket = crypto.randomBytes(32).toString('base64url');
      webSocketTickets.set(ticket, { principal, expiresAt: now + 30_000 });
      return res.json({ ticket, expires_in: 30 });
    },

    async listChats(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal) return safeError(res, 401, 'valid bearer token required');
      try {
        const chats = await ChatModel.listChatsForPrincipal(principal);
        return res.json(chats);
      } catch (error) {
        console.error('Failed to list chats:', error.code || error.message);
        return safeError(res, 500, 'db error');
      }
    },

    async getHistory(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal) return safeError(res, 401, 'valid bearer token required');
      if (!UUID_RE.test(req.params.id)) return safeError(res, 400, 'invalid chat id');

      try {
        const chat = await ChatModel.findChatById(req.params.id);
        if (!ownsChat(chat, principal)) return safeError(res, 404, 'chat not found');
        return res.json(await ChatModel.getHistory(req.params.id));
      } catch (error) {
        console.error('Failed to load chat history:', error.code || error.message);
        return safeError(res, 500, 'failed to load chat history');
      }
    },

    async createChat(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal || principal.type !== 'user') return safeError(res, 401, 'valid user bearer token required');
      const type = req.body?.type;
      if (type !== 'admin') return safeError(res, 400, "chat type must be 'admin'");
      if (req.body?.user_id && req.body.user_id !== principal.id) return safeError(res, 403, 'forbidden');

      try {
        const chat = await ChatModel.createAdminChat(principal.id);
        hub.broadcastParticipants(chat, { action: 'new_chat', chat });
        return res.json(chat);
      } catch (error) {
        console.error('Failed to create chat:', error.code || error.message);
        return safeError(res, 500, 'db error');
      }
    },

    async sendMessage(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal) return safeError(res, 401, 'unauthorized: valid bearer token required');

      const senderType = req.body?.sender_type;
      if (senderType !== principal.type) return safeError(res, 403, 'sender_type does not match authenticated user');
      const body = typeof req.body?.body === 'string' ? req.body.body : '';
      let type = typeof req.body?.type === 'string' ? req.body.type : '';
      const chatID =
        typeof req.body?.chat_id === 'string' && UUID_RE.test(req.body.chat_id) ? req.body.chat_id : null;

      if (type === 'image' && !req.file) return safeError(res, 400, 'image file required');
      if (req.file && type && type !== 'image') return safeError(res, 400, "file uploads require type 'image'");
      if (req.file) type = 'image';
      if (!CHAT_TYPES.has(type)) return safeError(res, 400, 'invalid message type');
      if (!body && !req.file) return safeError(res, 400, 'message body required');
      if (body.length > MAX_TEXT_LENGTH) return safeError(res, 413, 'message body too large');

      try {
        const { message, createdChat } = await ChatModel.resolveTargetAndSendMessage({
          principal,
          chatID,
          type,
          body,
          fileUploadFn: req.file ? (resolvedChatId) => uploadChatImage(req.file, resolvedChatId) : null,
        });

        if (createdChat) {
          hub.broadcastParticipants(createdChat, { action: 'new_chat', chat: createdChat });
        }
        broadcastNewMessage(message);
        return res.json(message);
      } catch (error) {
        if (error.status) return safeError(res, error.status, error.message);
        console.error('Failed to send chat message:', error.code || error.message);
        return safeError(res, 500, 'db error');
      }
    },

    async deleteChat(req, res) {
      const principal = await resolvePrincipal(req);
      if (!principal) return safeError(res, 401, 'authentication required');
      if (!UUID_RE.test(req.params.id)) return safeError(res, 400, 'invalid chat id');

      try {
        const imageURLs = await ChatModel.deleteChatAndGetImages(req.params.id, principal);
        if (!imageURLs) return safeError(res, 404, 'chat not found');
        if (imageURLs.length) {
          await removeFiles({ bucket: BUCKET, paths: imageURLs });
        }
        return res.json({ message: 'chat and messages deleted successfully' });
      } catch (error) {
        console.error('Failed to delete chat:', error.code || error.message);
        return safeError(res, 500, 'failed to delete chat');
      }
    },
  };
}

module.exports = { createChatController };
