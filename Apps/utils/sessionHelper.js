const jwt = require('jsonwebtoken');

const BUYER_COOKIE_NAME = 'buyer_info';
const LEGACY_BUYER_COOKIE_NAME = 'user_info';
const SELLER_COOKIE_NAME = 'seller_info';

function safeJsonParse(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    try {
      return JSON.parse(decodeURIComponent(raw));
    } catch {
      return null;
    }
  }
}

function isHttpsRequest(req) {
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return Boolean(req?.secure || proto === 'https');
}

function getCookieOptions(req, { httpOnly = true, maxAge = 7 * 24 * 60 * 60 * 1000 } = {}) {
  const isHttps = isHttpsRequest(req);
  return {
    httpOnly,
    secure: isHttps,
    sameSite: isHttps ? 'None' : 'Lax',
    path: '/',
    maxAge,
  };
}

function setUserCookie(req, res, payload) {
  const opts = getCookieOptions(req, { httpOnly: true });
  res.cookie(BUYER_COOKIE_NAME, JSON.stringify(payload), opts);
  // Clear legacy overlapping cookie name to keep buyer cookie distinct
  res.clearCookie(LEGACY_BUYER_COOKIE_NAME, { path: '/' });
}

function clearUserCookie(req, res) {
  const opts = getCookieOptions(req, { httpOnly: true, maxAge: 0 });
  res.clearCookie(BUYER_COOKIE_NAME, opts);
  res.clearCookie(LEGACY_BUYER_COOKIE_NAME, { path: '/' });
}

function setSellerCookie(req, res, seller) {
  if (!seller?.id) return;
  const payload = {
    id: seller.id,
    seller_id: seller.id,
    email: seller.email,
    store_name: seller.store_name || 'Toko Seller',
  };
  const opts = getCookieOptions(req, { httpOnly: false });
  res.cookie(SELLER_COOKIE_NAME, JSON.stringify(payload), opts);
}

function clearSellerCookie(req, res) {
  const opts = getCookieOptions(req, { httpOnly: false, maxAge: 0 });
  res.clearCookie(SELLER_COOKIE_NAME, opts);
}

function parseUserCookie(req) {
  return (
    safeJsonParse(req.cookies?.[BUYER_COOKIE_NAME]) ||
    safeJsonParse(req.cookies?.[LEGACY_BUYER_COOKIE_NAME])
  );
}

function parseSellerCookie(req) {
  const parsed = safeJsonParse(req.cookies?.[SELLER_COOKIE_NAME]);
  if (parsed && (parsed.id || parsed.seller_id)) {
    return {
      ...parsed,
      id: parsed.id || parsed.seller_id,
      seller_id: parsed.seller_id || parsed.id,
    };
  }
  return req.resolvedSellerInfo || null;
}

function getBearerUserId(req) {
  const auth = req.headers?.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
    return decoded?.id || null;
  } catch {
    return null;
  }
}

module.exports = {
  BUYER_COOKIE_NAME,
  SELLER_COOKIE_NAME,
  clearSellerCookie,
  clearUserCookie,
  getBearerUserId,
  getCookieOptions,
  parseSellerCookie,
  parseUserCookie,
  safeJsonParse,
  setSellerCookie,
  setUserCookie,
};
