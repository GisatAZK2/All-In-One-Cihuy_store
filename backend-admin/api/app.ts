import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'http';
import cors from 'cors';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import apicache from 'apicache';
import path from 'path';

import type {} from './types/express';

const { isDatabaseConfigured, isSqlProvider } = require('./database/provider');
const { ensureSchema } = require('./database/schema');
const { UPLOADS_ROOT, privateStorageHandler } = require('./services/storageService');
const UserModel = require('./models/UserModel');
const SellerModel = require('./models/SellerModel');
const {
  getBearerUserId,
  parseSellerCookie,
  parseUserCookie,
  setSellerCookie,
} = require('./utils/sessionHelper');

// === Middleware & Cron Jobs ===
const requireApiKey = require('./middleware/requireApiKey');
const startRestoreStockJobs = require('./utils/restoreStock');
const { startFlashSaleCron } = require('./utils/cron');
const { startAutoCancelCron } = require('./utils/autocancelorder');
const { startAutoDeleteCron } = require('./utils/autodeletorder');
const { startAutoCompleteCron } = require('./utils/autocompleteorder');
const { startDeleteUnverifiedCron } = require('./utils/deletedataseller');
const webhookpayment = require('./utils/webhookpayment');

// === Buyer & Shared Routes (MVC) ===
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/product');
const categoryRoutes = require('./routes/category');
const searchRoutes = require('./routes/search');
const cleanRoutes = require('./utils/cleanup');
const orderRoutes = require('./routes/orderRoutes');
const shareRoutes = require('./routes/ogpmeta');
const cartRoutes = require('./routes/cart');
const ratingCustomerRoutes = require('./routes/ratingcustomer');
const discountRoutes = require('./routes/discount');
const sellerWithProductsRoutes = require('./routes/seller');
const paymentBuyerRoutes = require('./routes/finance');
const { router: wilayahRoutes } = require('./utils/wilayahutils');

// === Seller Sub-Routes (MVC) ===
const authSellerRoutes = require('./routes/seller/auth');
const orderSellerRoutes = require('./routes/seller/order');
const formSellerRoutes = require('./routes/seller/forum-pendaftaran');
const promoteProductSellerRoutes = require('./routes/seller/promote');
const productSellerRoutes = require('./routes/seller/product');
const ratingSellerRoutes = require('./routes/seller/rating');
const statistikSellerRoutes = require('./routes/seller/stastikdata');
const awbLabelSellerRoutes = require('./routes/seller/awb');
const paymentSellerRoutes = require('./routes/seller/finance');

// === Global Sticker & Stage 2-3 Routes ===
const stickerRoutes = require('./routes/sticker');
const { buyerDisputeRoutes, sellerDisputeRoutes } = require('./routes/disputeRoutes');
const { publicGrowthRoutes, sellerVoucherRoutes } = require('./routes/growthRoutes');
const {
  buyerNotificationRoutes,
  sellerNotificationRoutes,
  sellerKycRoutes,
} = require('./routes/notificationRoutes');

// === App & Server ===
export const app = express();
export const server = http.createServer(app);

// === Optional Auto-Schema for Local/SQL Providers ===
if (isSqlProvider() && process.env.DB_AUTO_MIGRATE === 'true' && isDatabaseConfigured()) {
  ensureSchema().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Database auto-migration error:', message);
  });
}

// === Request Logger ===
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = process.hrtime.bigint();
  let logged = false;

  const logRequest = () => {
    if (logged) return;
    logged = true;
    const duration = (Number(process.hrtime.bigint() - start) / 1e6).toFixed(2);
    const status = res.statusCode;

    let statusColor = '\x1b[32m';
    if (status >= 500) statusColor = '\x1b[31m';
    else if (status >= 400) statusColor = '\x1b[33m';
    else if (status >= 300) statusColor = '\x1b[36m';

    const reset = '\x1b[0m';
    const methodColor = '\x1b[35m';
    const gray = '\x1b[90m';

    console.log(
      `${methodColor}[${req.method}]${reset} ${req.originalUrl || req.url} ${statusColor}${status}${reset} - ${gray}${duration}ms${reset}`
    );
  };

  res.on('finish', logRequest);
  res.on('close', logRequest);
  next();
});

// === Chat REST + WebSocket API ===
const chatProxy = require('./routes/chatRoutes');
chatProxy(app, server);

// === CORS Configuration (Supports client-user cross-origin credentials) ===
const corsOptions: cors.CorsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-API-Key',
    'x-api-key',
    'ngrok-skip-browser-warning',
    'X-Requested-With',
  ],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
const jsonParser = bodyParser.json({ limit: '10mb' });
app.use((req: Request, res: Response, next: NextFunction) => {
  // Let Next.js App Router parse its own /api/* request stream
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next();
  }
  return jsonParser(req, res, next);
});
app.use(cookieParser());

// === Malformed JSON Error Handler ===
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in (err as object)) {
    res.status(400).json({ error: 'Format JSON tidak valid' });
    return;
  }
  next(err);
});

// === Health Check ===
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'cihuy-backend-admin',
    timestamp: new Date().toISOString(),
  });
});

// === Local Storage ===
app.use('/storage/private', privateStorageHandler);
app.use('/uploads', (_req: Request, res: Response, next: NextFunction) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  next();
});
app.use('/uploads', express.static(UPLOADS_ROOT, { dotfiles: 'deny', index: false, fallthrough: true }));

// === Favicon ===
app.get('/favicon.ico', (_req: Request, res: Response) => {
  res.type('image/png');
  res.sendFile(path.join(__dirname, 'routes', 'assets', 'favicon.png'));
});

// === Share Endpoint ===
app.use('/share', shareRoutes);

// === Webhook Payment Endpoint (skip API key) ===
app.use('/payment', webhookpayment);

// === API Key Middleware ===
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqPath = req.path.toLowerCase();
  const backendApiRoots = [
    '/auth',
    '/product',
    '/categories',
    '/search',
    '/clean',
    '/order',
    '/cart',
    '/sticker',
    '/discount',
    '/rating',
    '/paymentuser',
    '/seller',
    '/wilayah',
  ];
  const isBackendApi = backendApiRoots.some(
    (root) => reqPath === root || reqPath.startsWith(`${root}/`)
  );
  const pathParts = reqPath.split('/').filter(Boolean);
  const storefrontSellerPage =
    pathParts.length === 3 &&
    pathParts[0] === 'seller' &&
    pathParts[1] !== 'v1' &&
    pathParts[2] !== 'ratings';

  if (
    !isBackendApi ||
    storefrontSellerPage ||
    reqPath.startsWith('/share') ||
    reqPath.startsWith('/chat') ||
    reqPath.startsWith('/payment') ||
    reqPath.startsWith('/uploads') ||
    reqPath === '/health'
  ) {
    return next();
  }
  return requireApiKey(req, res, next);
});

// === Cache Middleware ===
const cache = apicache.middleware;

// === Business Routes ===
app.use('/auth', authRoutes);
app.use('/product', productRoutes);
app.use(wilayahRoutes);
app.use('/categories', cache('10 minutes'), categoryRoutes);
app.use('/search', searchRoutes);
app.use('/clean', cleanRoutes);
app.use('/order', orderRoutes);
app.use('/cart', cache('10 seconds'), cartRoutes);
app.use('/sticker', stickerRoutes);
app.use('/discount', discountRoutes);
app.use('/rating', ratingCustomerRoutes);
app.use('/paymentuser', paymentBuyerRoutes);
app.use('/disputes', buyerDisputeRoutes);
app.use('/growth', publicGrowthRoutes);
app.use('/notifications', buyerNotificationRoutes);
app.use('/seller', cache('10 seconds'), sellerWithProductsRoutes);

// === Seller V1 Routes ===
const sellerRouter = express.Router();

sellerRouter.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = parseSellerCookie(req);
    if (existing?.id) return next();

    const userId = getBearerUserId(req) || parseUserCookie(req)?.id;
    if (!userId) return next();

    const user = await UserModel.findById(userId, ['id', 'email', 'verified']);
    if (!user?.verified || !user.email) return next();

    const seller = await SellerModel.findByEmail(user.email, ['id', 'email', 'store_name']);
    if (seller?.id) {
      req.resolvedSellerInfo = {
        id: seller.id,
        seller_id: seller.id,
        email: seller.email,
        store_name: seller.store_name || 'Toko Seller',
      };
      setSellerCookie(req, res, seller);
    }
  } catch {
    // Non-fatal fallback; controllers enforce seller auth independently
  }
  return next();
});

sellerRouter.use('/auth', authSellerRoutes);
sellerRouter.use('/order', orderSellerRoutes);
sellerRouter.use('/forum-pendaftaran', formSellerRoutes);
sellerRouter.use('/products', productSellerRoutes);
sellerRouter.use('/promoteseller', promoteProductSellerRoutes);
sellerRouter.use('/ratingseller', ratingSellerRoutes);
sellerRouter.use('/statsSeller', statistikSellerRoutes);
sellerRouter.use('/awbseller', awbLabelSellerRoutes);
sellerRouter.use('/payment', paymentSellerRoutes);
sellerRouter.use('/disputes', sellerDisputeRoutes);
sellerRouter.use('/notifications', sellerNotificationRoutes);
sellerRouter.use('/kyc', sellerKycRoutes);
sellerRouter.use('/vouchers', sellerVoucherRoutes);
sellerRouter.get('/test', (_req: Request, res: Response) => {
  res.json({ message: 'Seller V1 API aktif' });
});
app.use('/seller/V1', sellerRouter);

// Serve the built buyer storefront from both the API port and CLIENT_PORT.
// Keep this after API routes so existing endpoint contracts retain priority.
const clientDistDir = process.env.CLIENT_DIST_DIR || path.resolve(process.cwd(), '../client-user/dist');
app.use(express.static(clientDistDir, { index: false, fallthrough: true }));
app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
  if (!req.accepts('html')) return next();
  res.sendFile(path.join(clientDistDir, 'index.html'), (error) => {
    if (error) next(error);
  });
});

// === Start Cron Jobs (when DB configured and not disabled) ===
if (process.env.ENABLE_CRONS !== 'false' && isDatabaseConfigured()) {
  startRestoreStockJobs();
  startFlashSaleCron();
  startAutoCancelCron();
  startAutoDeleteCron();
  startAutoCompleteCron();
  startDeleteUnverifiedCron();
}

export default { app, server };

