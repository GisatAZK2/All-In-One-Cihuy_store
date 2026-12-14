const NodeCache = require('node-cache');
const seedrandom = require('seedrandom');
const CategoryModel = require('../models/CategoryModel');
const ProductModel = require('../models/ProductModel');
const RatingModel = require('../models/RatingModel');
const SellerModel = require('../models/SellerModel');
const { attachVariantsStockDiscountWithRealDiscount } = require('../utils/applyDiscountAndVariants');

const cache = new NodeCache({ stdTTL: 10 });

const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

function extractUUID(str) {
  const match = String(str || '').match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return match ? match[0] : null;
}

function enrichProductMetrics(p) {
  let avgRating = null;
  if (p.ratings?.length) {
    avgRating = p.ratings.reduce((acc, r) => acc + r.rating, 0) / p.ratings.length;
  }
  const seller = p.seller || p.sellers || {};
  return {
    ...p,
    avg_rating: avgRating ? Number(avgRating.toFixed(2)) : null,
    total_ratings: p.ratings ? p.ratings.length : 0,
    is_delivery_available: Boolean(seller.is_delivery_available),
    ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
  };
}

async function getNearbyByLocation(req, res) {
  const userLat = parseFloat(req.query.lat);
  const userLng = parseFloat(req.query.lng);
  if (Number.isNaN(userLat) || Number.isNaN(userLng)) {
    return res.status(400).json({ message: '❌ Koordinat tidak valid' });
  }

  try {
    const [sellers, products] = await Promise.all([
      SellerModel.findAll(['id', 'name', 'latitude', 'longitude', 'is_delivery_available', 'delivery_fee']),
      ProductModel.findAllWithDetails(),
    ]);
    const sellerMap = new Map<any, any>(sellers.map((s) => [s.id, s]));

    const merged = products
      .map((product) => {
        const seller = sellerMap.get(product.seller_id);
        const distanceInKm =
          seller && seller.latitude != null && seller.longitude != null
            ? haversineDistance(userLat, userLng, seller.latitude, seller.longitude)
            : Infinity;
        return {
          ...enrichProductMetrics(product),
          sellerName: seller?.name,
          distanceInKm: +distanceInKm.toFixed(2),
        };
      })
      .filter((p) => p.distanceInKm <= 40);

    const mergedWithVariants = await attachVariantsStockDiscountWithRealDiscount(merged);
    return res.status(200).json({
      message: `✅ Ditemukan ${mergedWithVariants.length} produk dalam radius 40 km`,
      products: mergedWithVariants,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil produk nearby', error: error.message });
  }
}

async function getTerlaris(_req, res) {
  try {
    const products = await ProductModel.findAllWithDetails();
    const processed = products
      .map((p) => ({ ...enrichProductMetrics(p), total_terjual: p.terjual ?? 0 }))
      .sort((a, b) => b.total_terjual - a.total_terjual);
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(processed);
    return res.status(200).json({
      message: `🔥 ${productsWithVariants.length} produk terlaris`,
      products: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil produk terlaris', error: error.message });
  }
}

async function getAllProducts(_req, res) {
  try {
    const products = await ProductModel.findAllWithDetails();
    const productsWithExtras = products.map(enrichProductMetrics);
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(productsWithExtras);
    return res.status(200).json({ message: `✅ ${products.length} produk`, products: productsWithVariants });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil semua produk', error: error.message });
  }
}

async function getSortedByDiscount(_req, res) {
  try {
    const products = await ProductModel.findAllWithDetails();
    const productsWithExtras = products.map(enrichProductMetrics);
    let productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(productsWithExtras);
    productsWithVariants = productsWithVariants.sort((a, b) => b.discountPercentage - a.discountPercentage);
    return res.status(200).json({
      message: `✅ ${productsWithVariants.length} produk (urut diskon terbesar)`,
      products: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil semua produk', error: error.message });
  }
}

async function getTrending(req, res) {
  try {
    const categories = await CategoryModel.findAll();
    if (!categories.length) return res.status(404).json({ message: '❌ Tidak ada kategori tersedia' });

    let mainCategoryFromHistory = null;
    let uniqueKeywords = [];
    const searchHistoryCookie = req.cookies?.user_search_history;
    if (searchHistoryCookie) {
      try {
        const parsed = JSON.parse(decodeURIComponent(searchHistoryCookie));
        const history = Array.isArray(parsed) ? parsed : [];
        uniqueKeywords = [
          ...new Set<any>(history.flatMap((q) => String(q).toLowerCase().split(/\s+/)).filter((k) => k.length > 1)),
        ].slice(0, 5);
        if (uniqueKeywords.length) {
          const matchingCategories = await CategoryModel.findByNameKeywords(uniqueKeywords);
          if (matchingCategories.length) {
            mainCategoryFromHistory = matchingCategories[Math.floor(Math.random() * matchingCategories.length)];
          }
        }
      } catch {
        // Ignore malformed search history cookie
      }
    }

    const products = await ProductModel.findAllWithDetails();
    if (!products.length) return res.status(404).json({ message: '❌ Tidak ada produk tersedia' });

    const productsWithExtras = products.map(enrichProductMetrics);
    const today = new Date().toISOString().slice(0, 10);
    const rng = seedrandom(today);
    const pickRandom = (arr, count) => [...arr].sort(() => rng() - 0.5).slice(0, count);

    const randomCategory = mainCategoryFromHistory || categories[Math.floor(rng() * categories.length)];
    const fromCategory = productsWithExtras.filter((p) => p.category_id === randomCategory.id);
    const otherProducts = productsWithExtras.filter((p) => p.category_id !== randomCategory.id);

    const totalTrending = Math.min(20, productsWithExtras.length);
    const catCount = Math.ceil(totalTrending * 0.6);
    const otherCount = totalTrending - catCount;

    let trendingProducts = [...pickRandom(fromCategory, catCount), ...pickRandom(otherProducts, otherCount)];
    trendingProducts = await attachVariantsStockDiscountWithRealDiscount(trendingProducts);
    trendingProducts.sort(() => rng() - 0.5);

    return res.status(200).json({
      message: mainCategoryFromHistory
        ? `🔥 Trending personal berdasarkan riwayat search Anda di kategori "${randomCategory.name}" (60%) + kategori lain (40%)`
        : `🔥 Trending produk dari kategori "${randomCategory.name}" (60%) + kategori lain (40%)`,
      date: today,
      total: trendingProducts.length,
      main_category: randomCategory.name,
      personalized: Boolean(mainCategoryFromHistory),
      search_keywords_used: uniqueKeywords,
      products: trendingProducts,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil trending produk', error: error.message });
  }
}

async function getByCategory(req, res) {
  const { category_id } = req.params;
  try {
    const category = await CategoryModel.findById(category_id);
    if (!category) return res.status(404).json({ message: '❌ Kategori tidak ditemukan' });

    const products = await ProductModel.findAllWithDetails({ categoryId: category_id, includeOrderItems: true });
    const productsWithExtras = products.map((p) => ({
      ...enrichProductMetrics(p),
      total_sold: (p.order_items || []).reduce((acc, o) => acc + (o.quantity || 0), 0),
    }));
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(productsWithExtras);

    return res.status(200).json({
      message: `✅ Ditemukan ${products.length} produk dalam kategori "${category.name}"`,
      category: category.name,
      products: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Server error', error: error.message });
  }
}

async function getProductById(req, res) {
  const id = extractUUID(req.params.id);
  if (!id) return res.status(400).json({ message: '❌ ID produk tidak valid' });

  const cached = cache.get(`product_${id}`);
  if (cached) return res.status(200).json({ message: '✅ Produk ditemukan (cache)', product: cached });

  try {
    const product = await ProductModel.findById(id);
    if (!product) return res.status(404).json({ message: '❌ Produk tidak ditemukan' });

    const [withVariants] = await attachVariantsStockDiscountWithRealDiscount([product]);
    const seller = product.seller || {};
    const result = {
      ...withVariants,
      seller: {
        id: seller.id,
        name: seller.name,
        email: seller.email,
        phone: seller.phone,
        store_name: seller.store_name,
        store_address: seller.store_address,
        store_image_url: seller.store_image_url,
      },
      is_delivery_available: Boolean(seller.is_delivery_available),
      ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
    };

    cache.set(`product_${id}`, result);
    return res.status(200).json({ message: '✅ Produk ditemukan', product: result });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal mengambil produk', error: err.message });
  }
}

async function getProductRatings(req, res) {
  const productId = extractUUID(req.params.productId);
  if (!productId) return res.status(400).json({ message: '❌ ID produk tidak valid' });

  try {
    const ratings = await RatingModel.findByProductId(productId);
    if (!ratings.length) {
      return res.status(200).json({
        message: '⚠️ Produk ini belum punya rating.',
        average_rating: 0,
        total_reviews: 0,
        ratings: [],
      });
    }
    const total = ratings.reduce((sum, r) => sum + r.rating, 0);
    return res.status(200).json({
      message: '✅ Rating produk berhasil diambil.',
      average_rating: Number((total / ratings.length).toFixed(2)),
      total_reviews: ratings.length,
      ratings,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getProductSuggestions(req, res) {
  const id = extractUUID(req.params.id);
  if (!id) return res.status(400).json({ message: '❌ ID produk tidak valid' });

  try {
    const [product, ratings] = await Promise.all([
      ProductModel.findById(id),
      RatingModel.findByProductId(id),
    ]);
    if (!product) return res.status(404).json({ message: '❌ Produk tidak ditemukan' });

    const avgRating = ratings.length ? ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length : null;
    const seller = product.seller || {};
    const baseProduct = {
      id: product.id,
      name: product.product_name,
      avg_rating: avgRating ? Number(avgRating.toFixed(2)) : null,
      total_ratings: ratings.length,
      is_delivery_available: Boolean(seller.is_delivery_available),
      ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
    };

    if (!product.product_name) {
      return res.status(400).json({ message: '❌ Produk tidak punya field product_name untuk pencarian terkait' });
    }

    const keywords = product.product_name.split(' ').filter((w) => w.length > 2);
    if (!keywords.length) {
      return res.status(200).json({
        message: '✅ Tidak ada keyword relevan untuk produk terkait',
        base_product: baseProduct,
        suggestions: [],
      });
    }

    const related = await ProductModel.findRelatedByKeywords(keywords, id, 10);
    const relatedWithExtras = related.map(enrichProductMetrics);
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(relatedWithExtras);

    return res.status(200).json({
      message: `✅ ${productsWithVariants.length} produk terkait ditemukan`,
      base_product: baseProduct,
      suggestions: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil produk terkait', error: error.message });
  }
}

module.exports = {
  getAllProducts,
  getByCategory,
  getNearbyByLocation,
  getProductById,
  getProductRatings,
  getProductSuggestions,
  getSortedByDiscount,
  getTerlaris,
  getTrending,
};
