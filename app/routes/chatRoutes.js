const { URL } = require('url');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const express = require('express');
const multer = require('multer');
const { createChatController } = require('../controllers/chatController');

const MESSAGE_LIMIT = 10 * 1024 * 1024;

function normalizeChatPath(req, _res, next) {
  const originalURL = new URL(req.originalUrl || req.url, 'http://localhost');
  let pathname = originalURL.pathname;
  req.chatSurface = pathname.toLowerCase().startsWith('/seller/v1/');
  if (pathname.toLowerCase().startsWith('/seller/v1/')) {
    pathname = pathname.slice('/seller/v1'.length);
  }
  pathname = pathname.replace(/^\/chats\/chats(?=\/|\?|$)/i, '/chats');
  pathname = pathname.replace(/^\/chats\/messages(?=\/|\?|$)/i, '/messages');
  pathname = pathname.replace(/^\/messages\/messages(?=\/|\?|$)/i, '/messages');
  req.url = `${pathname}${originalURL.search}`;
  next();
}

module.exports = function registerChatRoutes(app, server) {
  const controller = createChatController(server);
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MESSAGE_LIMIT, files: 1, fields: 8 },
  });

  const router = express.Router();
  router.get('/health', controller.health);
  router.post('/chats/ws-ticket', controller.issueWsTicket);
  router.get('/chats/list', controller.listChats);
  router.get('/chats/:id/messages', controller.getHistory);
  router.post('/chats/create', controller.createChat);
  router.post(
    '/messages/send',
    (req, res, next) => {
      upload.single('file')(req, res, (error) => {
        if (!error) return next();
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({
          message: status === 413 ? 'image file too large' : 'invalid message upload',
        });
      });
    },
    controller.sendMessage
  );
  router.delete('/chats/:id', controller.deleteChat);

  const chatCors = cors({
    origin: '*',
    credentials: false,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  app.get('/health', controller.health);
  app.use(
    ['/chats', '/messages', '/seller/v1/chats', '/seller/v1/messages'],
    chatCors,
    cookieParser(),
    express.json({ limit: '1mb' }),
    normalizeChatPath,
    (req, res, next) => router.handle(req, res, next)
  );
};
