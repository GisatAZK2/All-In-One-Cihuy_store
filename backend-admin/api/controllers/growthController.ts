const jwt = require('jsonwebtoken');
const GrowthModel = require('../models/GrowthModel');
const SellerModel = require('../models/SellerModel');
const UserModel = require('../models/UserModel');
const { parseSellerCookie, parseUserCookie } = require('../utils/sessionHelper');

async function resolveBuyerUser(req: any) {
  const cookieUser = parseUserCookie(req);
  if (cookieUser?.id) return cookieUser;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const decoded: any = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      if (decoded?.id) return { id: decoded.id };
    } catch {
      return null;
    }
  }
  return null;
}

async function resolveSellerPrincipal(req: any) {
  if (req.resolvedSellerInfo?.id) return req.resolvedSellerInfo;
  const sellerCookie = parseSellerCookie(req);
  if (sellerCookie?.id) return sellerCookie;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const decoded: any = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      if (decoded?.id) {
        const user = await UserModel.findById(decoded.id, ['id', 'email', 'verified']);
        if (user?.verified && user.email) {
          return await SellerModel.findByEmail(user.email, ['id', 'store_name', 'email']);
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function getNearbyStores(req: any, res: any) {
  try {
    const lat = req.query?.lat != null ? Number(req.query.lat) : undefined;
    const lng = req.query?.lng != null ? Number(req.query.lng) : undefined;
    const radiusKm = req.query?.radius_km != null ? Number(req.query.radius_km) : 20;
    const onlyVerified = String(req.query?.verified_only || '').toLowerCase() === 'true';
    const search = req.query?.q ? String(req.query.q) : '';

    const stores = await GrowthModel.findNearbyStores({
      lat: Number.isFinite(lat) ? lat : undefined,
      lng: Number.isFinite(lng) ? lng : undefined,
      radiusKm: Number.isFinite(radiusKm) ? radiusKm : 20,
      onlyVerified,
      search,
    });
    return res.json({ stores, total: stores.length });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function getDeliveryQuote(req: any, res: any) {
  try {
    const { seller_id, buyer_lat, buyer_lng, pickup_method } = req.body;
    const quote = await GrowthModel.calculateDynamicDeliveryQuote({
      sellerId: seller_id,
      buyerLat: Number(buyer_lat),
      buyerLng: Number(buyer_lng),
      pickupMethod: pickup_method,
    });
    return res.json({ quote });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message });
  }
}

async function listPublicVouchers(req: any, res: any) {
  try {
    const sellerId = req.query?.seller_id ? String(req.query.seller_id) : undefined;
    const vouchers = await GrowthModel.listVouchers({ sellerId, activeOnly: true });
    return res.json({ vouchers });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function validateVoucher(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    const result = await GrowthModel.validateVoucherForOrder({
      code: req.body.code,
      userId: buyer?.id,
      sellerId: req.body.seller_id || null,
      subtotal: Number(req.body.subtotal || 0),
    });
    if (!result.valid) return res.status(400).json(result);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function getMyLoyalty(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const data = await GrowthModel.getLoyaltyWallet(buyer.id);
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function getMyWishlist(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const items = await GrowthModel.listWishlist(buyer.id);
    return res.json({ items });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function toggleWishlist(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const result = await GrowthModel.toggleWishlist({
      userId: buyer.id,
      productId: req.body.product_id,
      variantId: req.body.variant_id || null,
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function createAffiliateLink(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const link = await GrowthModel.createOrGetAffiliateLink({
      userId: buyer.id,
      productId: req.body.product_id,
    });
    return res.status(201).json({ link });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function getMyAffiliateStats(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const stats = await GrowthModel.listAffiliateStats(buyer.id);
    return res.json(stats);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function trackAffiliateClick(req: any, res: any) {
  try {
    const link = await GrowthModel.trackAffiliateClick(req.params.code);
    if (!link) return res.status(404).json({ error: 'Kode affiliate tidak ditemukan.' });
    return res.json({ tracked: true, product_id: link.product_id, code: link.code });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

// === Seller Voucher Management ===
async function listSellerVouchers(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const vouchers = await GrowthModel.listVouchers({ sellerId: seller.id });
    return res.json({ vouchers });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function createSellerVoucher(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const voucher = await GrowthModel.createVoucher({
      ...req.body,
      seller_id: seller.id,
      scope: 'seller',
    });
    return res.status(201).json({ voucher });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function deleteSellerVoucher(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    await GrowthModel.deleteVoucher(req.params.id, seller.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createAffiliateLink,
  createSellerVoucher,
  deleteSellerVoucher,
  getDeliveryQuote,
  getMyAffiliateStats,
  getMyLoyalty,
  getMyWishlist,
  getNearbyStores,
  listPublicVouchers,
  listSellerVouchers,
  toggleWishlist,
  trackAffiliateClick,
  validateVoucher,
};

