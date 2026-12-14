const express = require('express');
const http = require('http');
const cors = require('cors');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const apicache = require('apicache');
const path = require('path');

const { isDatabaseConfigured, isSqlProvider } = require('./database/provider');
const { ensureSchema } = require('./database/schema');
const { UPLOADS_ROOT } = require('./services/storageService');
const UserModel = require('./models/UserModel');
const SellerModel = require('./models/SellerModel');
const {
  getBearerUserId,
  parseSellerCookie,
  parseUserCookie,
  setSellerCookie,
} = require('./utils/sessionHelper');

// === Middleware & Utils ===
const requireApiKey = require('./middleware/requireApiKey');
const startRestoreStockJobs = require('./utils/restoreStock');
const { startFlashSaleCron } = require('./utils/cron');
const { startAutoCancelCron } = require('./utils/autocancelorder');
const { startAutoDeleteCron } = require('./utils/autodeletorder');
const { startAutoCompleteCron } = require('./utils/autocompleteorder');
const { startDeleteUnverifiedCron } = require('./utils/deletedataseller');
const webhookpayment = require('./utils/webhookpayment');

// === Routes (MVC) ===
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/product');
const category = require('./routes/category');
const search = require('./routes/search');
const clean = require('./utils/cleanup');
const order = require('./routes/orderRoutes');
const share = require('./routes/ogpmeta');
const cart = require('./routes/cart');
const ratingcustomer = require('./routes/ratingcustomer');
const discount = require('./routes/discount');
const sellerWithProductsRoutes = require('./routes/seller');
const paymentbuyers = require('./routes/finance');
const { router: wilayah } = require('./utils/wilayahutils');

// === Seller sub-routes (MVC) ===
const authseller = require('./routes/seller/auth');
const orderseller = require('./routes/seller/order');
const formseller = require('./routes/seller/forum-pendaftaran');
const promoteproductseller = require('./routes/seller/promote');
const productseller = require('./routes/seller/product');
const ratingselelr = require('./routes/seller/rating');
const StatistikSeller = require('./routes/seller/stastikdata');
const awblabelseller = require('./routes/seller/awb');
const paymentseller = require('./routes/seller/finance');

// === Global Sticker ===
const sticker = require('./routes/sticker');

// === App & Server ===
const app = express();
const server = http.createServer(app);

// === Optional Auto-Schema for Local/SQL Providers ===
if (isSqlProvider() && process.env.DB_AUTO_MIGRATE === 'true' && isDatabaseConfigured()) {
  ensureSchema().catch((err) => {
    console.error('❌ Database auto-migration error:', err.message);
  });
}

// === Request Logger ===
app.use((req, res, next) => {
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

// === Chat REST + WebSocket API (JavaScript MVC Rewrite of Service-Chat) ===
const chatProxy = require('./routes/chatRoutes');
chatProxy(app, server);

// === CORS Configuration ===
const corsOptions = {
  origin: '*',
  credentials: false,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(cookieParser());

// === Local Upload Fallback Static Assets ===
app.use('/uploads', express.static(UPLOADS_ROOT));

// === Favicon ===
app.get('/favicon.ico', (_req, res) => {
  res.type('image/png');
  res.sendFile(path.join(__dirname, 'routes', 'assets', 'favicon.png'));
});

// === Share Endpoint ===
app.use('/share', share);

// === Webhook Payment Endpoint (skip API key) ===
app.use('/payment', webhookpayment);

// === API Key Middleware (Skip /share, /chat, /uploads, /payment, storefront seller page) ===
app.use((req, res, next) => {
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
  const isBackendApi = backendApiRoots.some((root) => reqPath === root || reqPath.startsWith(`${root}/`));
  const pathParts = reqPath.split('/').filter(Boolean);
  const storefrontSellerPage = pathParts.length === 3 && pathParts[0] === 'seller' && pathParts[2] !== 'ratings';

  if (
    !isBackendApi ||
    storefrontSellerPage ||
    reqPath.startsWith('/share') ||
    reqPath.startsWith('/chat') ||
    reqPath.startsWith('/payment') ||
    reqPath.startsWith('/uploads')
  ) {
    return next();
  }
  return requireApiKey(req, res, next);
});

// === Cache Middleware ===
const cache = apicache.middleware;

// === Routes ===
app.use('/auth', authRoutes);
app.use('/product', productRoutes);
app.use(wilayah);
app.use('/categories', cache('10 minutes'), category);
app.use('/search', search);
app.use('/clean', clean);
app.use('/order', order);
app.use('/cart', cache('10 seconds'), cart);
app.use('/sticker', sticker);
app.use('/discount', discount);
app.use('/rating', ratingcustomer);
app.use('/paymentuser', paymentbuyers);
app.use('/seller', cache('10 seconds'), sellerWithProductsRoutes);

// === Seller V1 Routes ===
const sellerRouter = express.Router();

// Resolve seller session from Bearer JWT or buyer cookie when seller_info cookie is absent
// so users who signed in via storefront with a dual-role seller account can enter /seller-portal seamlessly.
sellerRouter.use(async (req, res, next) => {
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

sellerRouter.use('/auth', authseller);
sellerRouter.use('/order', orderseller);
sellerRouter.use('/forum-pendaftaran', formseller);
sellerRouter.use('/products', productseller);
sellerRouter.use('/promoteseller', promoteproductseller);
sellerRouter.use('/ratingseller', ratingselelr);
sellerRouter.use('/statsSeller', StatistikSeller);
sellerRouter.use('/awbseller', awblabelseller);
sellerRouter.use('/payment', paymentseller);
sellerRouter.get('/test', (_req, res) => {
  res.json({ message: 'Seller V1 API aktif 🚀' });
});
app.use('/seller/V1', sellerRouter);

// === Start Cron Jobs (when DB configured and not disabled) ===
if (process.env.ENABLE_CRONS !== 'false' && isDatabaseConfigured()) {
  startRestoreStockJobs();
  startFlashSaleCron();
  startAutoCancelCron();
  startAutoDeleteCron();
  startAutoCompleteCron();
  startDeleteUnverifiedCron();
}

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  server.listen(PORT, () => console.log(`🚀 API running on port ${PORT}`));
}

module.exports = { app, server };
