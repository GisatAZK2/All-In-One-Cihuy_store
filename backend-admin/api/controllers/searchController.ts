const FollowModel = require('../models/FollowModel');
const ProductModel = require('../models/ProductModel');
const RatingModel = require('../models/RatingModel');
const SellerModel = require('../models/SellerModel');
const { attachVariantsStockDiscountWithRealDiscount } = require('../utils/applyDiscountAndVariants');

const getUnifiedSellerName = (seller) =>
  seller?.store_name || seller?.name || seller?.business_name || 'Unknown Seller';

async function attachRatingsAndFollowers() {
  const [ratings, followers] = await Promise.all([
    RatingModel.findAllWithSeller(),
    FollowModel.listAllSellerIds(),
  ]);

  const ratingMap = new Map<any, any>();
  for (const r of ratings) {
    const sid = r.products?.seller_id;
    if (!sid) continue;
    if (!ratingMap.has(sid)) ratingMap.set(sid, []);
    ratingMap.get(sid).push(r.rating);
  }

  const followerMap = new Map<any, any>();
  for (const f of followers) {
    followerMap.set(f.seller_id, (followerMap.get(f.seller_id) || 0) + 1);
  }

  return { ratingMap, followerMap };
}

async function calculateTotalSold(productIds) {
  if (!productIds?.length) return new Map<any, any>();
  const products = await ProductModel.findByIds(productIds, ['id', 'terjual']);
  const soldMap = new Map<any, any>();
  for (const p of products) soldMap.set(p.id, p.terjual || 0);
  return soldMap;
}

function enhanceProductsList(productsWithVariants, soldMap, ratingMap, followerMap) {
  return productsWithVariants.map((product) => {
    const seller = product.sellers || product.seller || {};
    const sellerRatings = ratingMap.get(product.seller_id) || [];
    const averageSellerRating = sellerRatings.length
      ? (sellerRatings.reduce((a, b) => a + b, 0) / sellerRatings.length).toFixed(2)
      : '0.00';

    let avg_rating = null;
    let total_reviews = 0;
    if (product.ratings?.length) {
      avg_rating = Number((product.ratings.reduce((acc, r) => acc + r.rating, 0) / product.ratings.length).toFixed(2));
      total_reviews = product.ratings.length;
    }

    return {
      ...product,
      seller_name: getUnifiedSellerName(seller),
      seller_average_rating: averageSellerRating,
      seller_total_reviews: sellerRatings.length,
      total_followers: followerMap.get(product.seller_id) || 0,
      avg_rating,
      total_reviews,
      terjual: soldMap.get(product.id) || 0,
      is_delivery_available: Boolean(seller.is_delivery_available),
      ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
      product_image_url: Array.isArray(product.product_image_url)
        ? product.product_image_url[0] || ''
        : product.product_image_url || '',
      sellers: undefined,
      ratings: undefined,
    };
  });
}

async function searchProducts(req, res) {
  const { q, limit = 20, offset = 0 } = req.query;
  if (!q || !q.trim()) return res.status(400).json({ message: '❌ Parameter "q" wajib diisi' });

  try {
    const keywords = [...new Set<any>(q.split(/[,\s]+/).map((k) => k.trim().toLowerCase()).filter(Boolean))];
    const productResults = await ProductModel.searchProducts({ query: q, keywords, limit: Number(limit), offset: Number(offset) });
    if (!productResults.length) {
      return res.status(200).json({ message: '❌ Tidak ditemukan produk dengan kata kunci tersebut', products: [] });
    }

    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(productResults);
    const [soldMap, { ratingMap, followerMap }] = await Promise.all([
      calculateTotalSold(productsWithVariants.map((p) => p.id)),
      attachRatingsAndFollowers(),
    ]);

    return res.status(200).json({
      message: `✅ Ditemukan ${productsWithVariants.length} produk`,
      keywords,
      products: enhanceProductsList(productsWithVariants, soldMap, ratingMap, followerMap),
      pagination: { limit: parseInt(limit, 10), offset: parseInt(offset, 10) },
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mencari data produk', error: error.message });
  }
}

async function searchSellers(req, res) {
  const { q, limit = 20, offset = 0 } = req.query;
  if (!q || !q.trim()) return res.status(400).json({ message: '❌ Parameter "q" wajib diisi' });

  try {
    const sellers = await SellerModel.searchByName(q, { limit: Number(limit), offset: Number(offset) });
    if (!sellers.length) {
      return res.status(200).json({
        message: '✅ Tidak ada seller ditemukan',
        sellers: [],
        pagination: { limit: parseInt(limit, 10), offset: parseInt(offset, 10) },
      });
    }

    const [{ ratingMap, followerMap }, allSellerProducts] = await Promise.all([
      attachRatingsAndFollowers(),
      Promise.all(sellers.map((s) => ProductModel.findAllWithDetails({ sellerId: s.id }))).then((lists) => lists.flat()),
    ]);

    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(allSellerProducts);
    const soldMap = await calculateTotalSold(productsWithVariants.map((p) => p.id));

    const productMap = new Map<any, any>();
    for (const p of productsWithVariants) {
      if (!productMap.has(p.seller_id)) productMap.set(p.seller_id, []);
      productMap.get(p.seller_id).push(p);
    }

    const sellersWithProducts = sellers.map((seller) => {
      const sellerRatings = ratingMap.get(seller.id) || [];
      const averageSellerRating = sellerRatings.length
        ? (sellerRatings.reduce((a, b) => a + b, 0) / sellerRatings.length).toFixed(2)
        : '0.00';
      const sellerProducts = productMap.get(seller.id) || [];
      const totalSold = sellerProducts.reduce((acc, p) => acc + (soldMap.get(p.id) || 0), 0);

      const products = sellerProducts
        .map((p) => {
          const avg_rating = p.ratings?.length
            ? Number((p.ratings.reduce((acc, r) => acc + r.rating, 0) / p.ratings.length).toFixed(2))
            : null;
          return {
            ...p,
            avg_rating,
            total_reviews: p.ratings?.length || 0,
            terjual: soldMap.get(p.id) || 0,
            is_delivery_available: seller.is_delivery_available,
            ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
            product_image_url: Array.isArray(p.product_image_url)
              ? p.product_image_url[0] || ''
              : p.product_image_url || '',
            ratings: undefined,
          };
        })
        .sort((a, b) => (b.terjual || 0) - (a.terjual || 0) || (b.avg_rating || 0) - (a.avg_rating || 0))
        .slice(0, 3);

      return {
        ...seller,
        seller_name: getUnifiedSellerName(seller),
        products,
        average_rating: averageSellerRating,
        total_reviews: sellerRatings.length,
        total_followers: followerMap.get(seller.id) || 0,
        total_sold: totalSold,
      };
    });

    return res.status(200).json({
      message: `✅ Ditemukan ${sellers.length} seller beserta 3 produk terbaik`,
      sellers: sellersWithProducts,
      pagination: { limit: parseInt(limit, 10), offset: parseInt(offset, 10) },
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mencari seller beserta produk', error: error.message });
  }
}

async function searchMeta(req, res) {
  const { q = '', search_type } = req.query;
  try {
    const searchTerm = `%${q.toLowerCase()}%`;
    let products = [];

    if (search_type === 'seller') {
      const sellers = await SellerModel.searchByName(q, { limit: null, columns: 'id, store_name, name, business_name' });
      const lists = await Promise.all(sellers.map((s) => ProductModel.findAllWithDetails({ sellerId: s.id })));
      products = lists.flat();
    } else {
      const [{ byProductName, bySellerStoreName }, variantMatches] = await Promise.all([
        ProductModel.searchByNameOrSeller({ searchTerm }),
        ProductModel.searchVariantsByName(searchTerm),
      ]);
      const currentIds = new Set<any>([...byProductName, ...bySellerStoreName].map((p) => p.id));
      const missingIds = [...new Set<any>(variantMatches.map((v) => v.product_id))].filter((id) => !currentIds.has(id));
      const missingProducts = missingIds.length
        ? await ProductModel.findByIds(missingIds).then((rows) => ProductModel.attachSellerAndRatings(rows))
        : [];
      const all = [...byProductName, ...bySellerStoreName, ...missingProducts];
      products = [...new Map<any, any>(all.map((p) => [p.id, p])).values()];
    }

    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(products);
    const [soldMap, { ratingMap, followerMap }] = await Promise.all([
      calculateTotalSold(productsWithVariants.map((p) => p.id)),
      attachRatingsAndFollowers(),
    ]);

    return res.status(200).json({
      message: `✅ ${productsWithVariants.length} produk ditemukan`,
      products: enhanceProductsList(productsWithVariants, soldMap, ratingMap, followerMap),
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mencari produk meta', error: error.message });
  }
}

async function suggest(req, res) {
  const { q, limit = 10, search_type } = req.query;
  if (!q || !q.trim()) return res.status(400).json({ message: '❌ Parameter "q" wajib diisi' });

  try {
    const keyword = q.toLowerCase().trim();
    const searchTerm = `%${keyword}%`;
    const numLimit = parseInt(limit, 10);

    let products = [];
    const keywordSet = new Set<any>();
    const keywordsDisplay = [];
    const sellerKeywords = [];

    if (search_type === 'seller') {
      const sellers = await SellerModel.searchByStoreName(q, { limit: numLimit });
      if (sellers.length) {
        const lists = await Promise.all(sellers.map((s) => ProductModel.findAllWithDetails({ sellerId: s.id, limit: numLimit })));
        products = lists.flat();
        sellers.forEach((s) => {
          if (s.store_name?.toLowerCase().includes(keyword) && !keywordSet.has(s.store_name.toLowerCase())) {
            keywordSet.add(s.store_name.toLowerCase());
            sellerKeywords.push(s.store_name);
          }
        });
      }
    } else {
      const [{ byProductName }, sellerMatches] = await Promise.all([
        ProductModel.searchByNameOrSeller({ searchTerm, limit: numLimit }),
        SellerModel.searchByStoreName(q, { limit: numLimit }),
      ]);
      const sellerProducts = sellerMatches.length
        ? (await Promise.all(sellerMatches.map((s) => ProductModel.findAllWithDetails({ sellerId: s.id, limit: numLimit })))).flat()
        : [];
      products = [...byProductName, ...sellerProducts];

      products.forEach((p) => {
        if (p.product_name?.toLowerCase().includes(keyword) && !keywordSet.has(p.product_name.toLowerCase())) {
          keywordSet.add(p.product_name.toLowerCase());
          keywordsDisplay.push(p.product_name);
        }
        const sName = p.sellers?.store_name || p.seller?.store_name;
        if (sName?.toLowerCase().includes(keyword) && !keywordSet.has(sName.toLowerCase())) {
          keywordSet.add(sName.toLowerCase());
          sellerKeywords.push(sName);
        }
        (p.keywords || [])
          .filter((k) => k.toLowerCase().includes(keyword))
          .forEach((k) => {
            if (!keywordSet.has(k.toLowerCase())) {
              keywordSet.add(k.toLowerCase());
              keywordsDisplay.push(k);
            }
          });
      });
    }

    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(products);
    const [soldMap, { ratingMap, followerMap }] = await Promise.all([
      calculateTotalSold(productsWithVariants.map((p) => p.id)),
      attachRatingsAndFollowers(),
    ]);

    return res.status(200).json({
      message: '✅ Suggestion ditemukan',
      keywords: [...keywordsDisplay, { seller: sellerKeywords }],
      products: enhanceProductsList(productsWithVariants, soldMap, ratingMap, followerMap),
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil suggestion', error: error.message });
  }
}

async function getAllProductsPaginated(req, res) {
  const { limit = 50, offset = 0 } = req.query;
  try {
    const products = await ProductModel.findAllWithDetails({ limit: Number(limit), offset: Number(offset) });
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(products);
    const [soldMap, { ratingMap, followerMap }] = await Promise.all([
      calculateTotalSold(productsWithVariants.map((p) => p.id)),
      attachRatingsAndFollowers(),
    ]);
    return res.status(200).json({
      message: `✅ ${productsWithVariants.length} produk`,
      products: enhanceProductsList(productsWithVariants, soldMap, ratingMap, followerMap),
      pagination: { limit: parseInt(limit, 10), offset: parseInt(offset, 10) },
    });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil semua produk', error: error.message });
  }
}

module.exports = { searchMeta, searchProducts, searchSellers, suggest, getAllProductsPaginated };
