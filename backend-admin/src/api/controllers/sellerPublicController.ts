const NodeCache = require('node-cache');
const FollowModel = require('../models/FollowModel');
const ProductModel = require('../models/ProductModel');
const RatingModel = require('../models/RatingModel');
const SellerModel = require('../models/SellerModel');
const { attachVariantsStockDiscountWithRealDiscount } = require('../utils/applyDiscountAndVariants');
const { parseUserCookie } = require('../utils/sessionHelper');

const cache = new NodeCache({ stdTTL: 10 });

async function getAllSellers(req, res) {
  const userInfo = parseUserCookie(req);

  try {
    const [sellers, allProductsRaw, ratings, followers, followedSellerIds] = await Promise.all([
      SellerModel.findAll(),
      ProductModel.findAllWithDetails(),
      RatingModel.findAllWithSeller(),
      FollowModel.listAllSellerIds(),
      userInfo?.id ? FollowModel.findSellerIdsByUser(userInfo.id) : Promise.resolve([]),
    ]);

    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(allProductsRaw);

    const productMap = new Map<any, any>();
    for (const product of productsWithVariants) {
      if (!productMap.has(product.seller_id)) productMap.set(product.seller_id, []);
      productMap.get(product.seller_id).push(product);
    }

    const sellerRatingMap = new Map<any, any>();
    const productRatingMap = new Map<any, any>();
    for (const r of ratings) {
      const sid = r.products?.seller_id;
      const pid = r.product_id;
      if (sid) {
        if (!sellerRatingMap.has(sid)) sellerRatingMap.set(sid, []);
        sellerRatingMap.get(sid).push(r.rating);
      }
      if (!productRatingMap.has(pid)) productRatingMap.set(pid, []);
      productRatingMap.get(pid).push(r.rating);
    }

    const followerMap = new Map<any, any>();
    for (const f of followers) {
      followerMap.set(f.seller_id, (followerMap.get(f.seller_id) || 0) + 1);
    }
    const followedSet = new Set<any>(followedSellerIds);

    const sellersWithProducts = sellers.map((seller) => {
      const rawProducts = productMap.get(seller.id) || [];
      const products = rawProducts.map((p) => {
        const pRatings = productRatingMap.get(p.id) || [];
        const avgRating = pRatings.length
          ? Number((pRatings.reduce((a, b) => a + b, 0) / pRatings.length).toFixed(2))
          : null;
        return {
          ...p,
          avg_rating: avgRating,
          total_ratings: pRatings.length,
          is_delivery_available: seller.is_delivery_available,
          ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
        };
      });

      const totalSold = products.reduce((acc, p) => acc + (p.terjual || 0), 0);
      const sellerRatings = sellerRatingMap.get(seller.id) || [];
      const avgSellerRating = sellerRatings.length
        ? (sellerRatings.reduce((a, b) => a + b, 0) / sellerRatings.length).toFixed(2)
        : '0.00';

      return {
        seller: { ...seller, products: undefined },
        products,
        total_sold: totalSold,
        average_rating: avgSellerRating,
        total_reviews: sellerRatings.length,
        total_followers: followerMap.get(seller.id) || 0,
        is_followed: followedSet.has(seller.id),
      };
    });

    cache.set('all_sellers_with_products', sellersWithProducts, 30);
    return res.status(200).json({
      message: `✅ ${sellersWithProducts.length} seller berhasil diambil`,
      data: sellersWithProducts,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan saat mengambil data', error: err.message });
  }
}

async function getSellerById(req, res) {
  const sellerId = req.params.id;
  const userInfo = parseUserCookie(req);
  const cacheKey = `seller_${sellerId}_${userInfo?.id || 'guest'}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return res.status(200).json({
      message: `✅ Seller & ${cached.products.length} produk berhasil diambil (cache)`,
      ...cached,
    });
  }

  try {
    const seller = await SellerModel.findById(sellerId);
    if (!seller) return res.status(404).json({ message: '❌ Seller tidak ditemukan' });

    const [products, followerCount, isFollowed] = await Promise.all([
      ProductModel.findAllWithDetails({ sellerId }),
      FollowModel.countBySeller(sellerId),
      userInfo?.id ? FollowModel.isFollowing(userInfo.id, sellerId) : Promise.resolve(false),
    ]);

    let productsWithExtras = products.map((p) => {
      const avgRating = p.ratings?.length
        ? p.ratings.reduce((acc, r) => acc + r.rating, 0) / p.ratings.length
        : null;
      return {
        ...p,
        avg_rating: avgRating ? Number(avgRating.toFixed(2)) : null,
        total_ratings: p.ratings ? p.ratings.length : 0,
        is_delivery_available: seller.is_delivery_available,
        ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
      };
    });

    productsWithExtras = await attachVariantsStockDiscountWithRealDiscount(productsWithExtras);
    const totalSold = productsWithExtras.reduce((acc, p) => acc + (p.terjual || 0), 0);

    const result = {
      seller,
      products: productsWithExtras,
      total_sold: totalSold,
      total_followers: followerCount || 0,
      is_followed: Boolean(isFollowed),
    };
    cache.set(cacheKey, result);

    return res.status(200).json({
      message: `✅ Seller & ${productsWithExtras.length} produk berhasil diambil`,
      ...result,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal mengambil data seller beserta produk', error: err.message });
  }
}

async function getSellerRatings(req, res) {
  try {
    const ratings = await RatingModel.findBySellerId(req.params.sellerId);
    if (!ratings.length) {
      return res.status(200).json({
        message: '⚠️ Seller ini belum punya rating.',
        average_rating: '0.00',
        total_reviews: 0,
        ratings: [],
      });
    }
    const total = ratings.reduce((sum, r) => sum + r.rating, 0);
    return res.status(200).json({
      message: '✅ Rating seller berhasil diambil.',
      average_rating: (total / ratings.length).toFixed(2),
      total_reviews: ratings.length,
      ratings,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function followSeller(req, res) {
  const userInfo = parseUserCookie(req);
  if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });
  const sellerId = req.params.id;
  if (userInfo.seller_id === sellerId || userInfo.id === sellerId) {
    return res.status(400).json({ message: '❌ Tidak bisa follow diri sendiri.' });
  }
  try {
    await FollowModel.follow(userInfo.id, sellerId);
    return res.json({ message: '✅ Berhasil follow seller.' });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal follow.', error: error.message });
  }
}

async function unfollowSeller(req, res) {
  const userInfo = parseUserCookie(req);
  if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });
  try {
    await FollowModel.unfollow(userInfo.id, req.params.id);
    return res.json({ message: '✅ Berhasil unfollow seller.' });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal unfollow.', error: error.message });
  }
}

module.exports = { followSeller, getAllSellers, getSellerById, getSellerRatings, unfollowSeller };
