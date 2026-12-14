const OrderModel = require('../models/OrderModel');
const ProductModel = require('../models/ProductModel');
const RatingModel = require('../models/RatingModel');
const { uploadFile } = require('../services/storageService');
const { parseUserCookie } = require('../utils/sessionHelper');

function requireUser(req, res, next) {
  const userInfo = parseUserCookie(req);
  if (!userInfo?.id) {
    return res.status(401).json({ message: '❌ Harus login.' });
  }
  req.user = userInfo;
  return next();
}

async function createRating(req, res) {
  try {
    const userInfo = parseUserCookie(req);
    if (!userInfo?.id) return res.status(401).json({ message: '❌ Harus login.' });

    const orderId = req.params.id;
    const { ratings } = JSON.parse(req.body.data || '{}');
    if (!Array.isArray(ratings)) {
      return res.status(400).json({ message: '⚠️ Data ratings tidak valid.' });
    }

    const order = await OrderModel.findById(orderId);
    if (!order) return res.status(404).json({ message: '❌ Order tidak ditemukan.' });
    if (String(order.user_id) !== String(userInfo.id)) {
      return res.status(403).json({ message: '⚠️ Tidak punya akses ke order ini.' });
    }
    if (order.status !== 'diterima oleh pembeli' && order.status !== 'diterima') {
      return res.status(400).json({ message: '⚠️ Hanya bisa kasih rating setelah order diterima.' });
    }

    const orderItems = await OrderModel.findOrderItems(orderId);
    const validMap = new Map<any, any>(
      orderItems.map((i) => [String(i.id).toLowerCase(), { product_id: i.product_id, variant_id: i.variant_id }])
    );

    const resultRatings = [];
    for (const r of ratings) {
      const validItem = validMap.get(String(r.orderItemId).toLowerCase());
      if (!validItem) continue;

      const existing = await RatingModel.findByOrderItemAndUser(r.orderItemId, userInfo.id);
      if (existing) {
        return res.status(400).json({ message: '⚠️ Kamu sudah memberi rating untuk item ini.' });
      }

      const reviewImages = [];
      if (req.files?.length) {
        for (const file of req.files.filter((f) => r.images?.includes(f.originalname))) {
          const filePath = `reviews/${Date.now()}_${file.originalname}`;
          const publicUrl = await uploadFile({
            bucket: 'review-images',
            filePath,
            buffer: file.buffer,
            contentType: file.mimetype,
            upsert: true,
          });
          reviewImages.push(publicUrl);
        }
      }

      const product = await ProductModel.findById(validItem.product_id);
      const variant = validItem.variant_id ? await ProductModel.findVariantById(validItem.variant_id) : null;

      const productSnapshot = {
        product_id: product?.id || validItem.product_id,
        product_name: product?.product_name || null,
        product_image_url: product?.product_image_url || null,
        variant_id: variant?.id || null,
        variant_name: variant?.variant_name || null,
        variant_image_url: variant?.variant_image_url || null,
      };

      const inserted = await RatingModel.create({
        order_id: orderId,
        order_item_id: r.orderItemId,
        product_id: validItem.product_id,
        variant_id: validItem.variant_id || null,
        user_id: userInfo.id,
        rating: r.rating,
        review_text: r.reviewText,
        review_images: reviewImages,
        product_snapshot: productSnapshot,
      });
      resultRatings.push(inserted);
    }

    if (resultRatings.length === 0) {
      return res.status(400).json({ message: '⚠️ Tidak ada rating valid.' });
    }

    return res.status(200).json({ message: '✅ Rating berhasil disimpan.', ratings: resultRatings });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getAllUserRatings(req, res) {
  try {
    const ratings = await RatingModel.findByUserId(req.user.id);
    return res.status(200).json({
      message: `✅ ${ratings.length} rating ditemukan`,
      ratings,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getRatingsByOrder(req, res) {
  try {
    const { orderId } = req.params;
    let ratings = await RatingModel.findByUserId(req.user.id, orderId);
    if (!ratings.length) {
      ratings = await RatingModel.findByUserId(req.user.id);
    }
    return res.status(200).json({
      message: `✅ ${ratings.length} rating untuk order ${orderId} (atau fallback user_id)`,
      ratings,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

module.exports = { createRating, getAllUserRatings, getRatingsByOrder, requireUser };
