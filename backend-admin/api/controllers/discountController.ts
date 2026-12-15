const { DateTime } = require('luxon');
const { v4: uuidv4 } = require('uuid');
const DiscountModel = require('../models/DiscountModel');
const ProductModel = require('../models/ProductModel');
const { uploadFile } = require('../services/storageService');
const { attachVariantsStockDiscountWithRealDiscount, toUtcDateTime } = require('../utils/applyDiscountAndVariants');
const { convertToWebp } = require('../utils/imageHelper');

function formatFlashSaleProducts(flashSaleProducts) {
  const result = [];
  for (const fsp of flashSaleProducts) {
    if (!fsp?.products?.id) continue;
    const pid = fsp.products.id;
    let avgRating = null;
    let totalRatings = 0;
    if (fsp.products.ratings?.length) {
      avgRating = Number((fsp.products.ratings.reduce((acc, r) => acc + r.rating, 0) / fsp.products.ratings.length).toFixed(2));
      totalRatings = fsp.products.ratings.length;
    }

    if (fsp.product_variants) {
      const variant = fsp.product_variants;
      result.push({
        id: `${pid}-${variant.id}`,
        original_product_id: pid,
        product_name: `${fsp.products.product_name} (${variant.variant_name || 'Default Variant'})`,
        product_image_url: variant.variant_image_url || fsp.products.product_image_url || [],
        product_price: variant.variant_price || fsp.products.product_price || 0,
        stock: variant.variant_stock || fsp.products.stock || 0,
        terjual: fsp.products.terjual || 0,
        avg_rating: avgRating,
        total_ratings: totalRatings,
        seller_name: fsp.sellers?.name || 'Unknown Seller',
        seller_id: fsp.sellers?.id || null,
        flash_sale_item_id: fsp.id,
        variant_id: variant.id,
        is_delivery_available: fsp.sellers?.is_delivery_available || false,
        ...(fsp.sellers?.is_delivery_available && { delivery_fee: fsp.sellers?.delivery_fee }),
      });
    } else {
      result.push({
        id: pid,
        original_product_id: pid,
        product_name: fsp.products.product_name,
        product_image_url: fsp.products.product_image_url || [],
        product_price: fsp.products.product_price || 0,
        stock: fsp.products.stock || 0,
        terjual: fsp.products.terjual || 0,
        avg_rating: avgRating,
        total_ratings: totalRatings,
        seller_name: fsp.sellers?.name || 'Unknown Seller',
        seller_id: fsp.sellers?.id || null,
        flash_sale_item_id: fsp.id,
        variant_id: null,
        is_delivery_available: fsp.sellers?.is_delivery_available || false,
        ...(fsp.sellers?.is_delivery_available && { delivery_fee: fsp.sellers?.delivery_fee }),
      });
    }
  }
  return result;
}

function mapFormattedFlashSaleProducts(products, productsWithDiscount) {
  return products.map((originalProduct) => {
    const discountedProduct = productsWithDiscount.find(
      (p) => p.original_product_id === originalProduct.original_product_id
    );
    if (!discountedProduct) {
      return {
        id: originalProduct.id,
        product_name: originalProduct.product_name,
        product_image_url: Array.isArray(originalProduct.product_image_url)
          ? originalProduct.product_image_url
          : [originalProduct.product_image_url || ''],
        product_price: originalProduct.product_price || 0,
        finalPrice: originalProduct.product_price || 0,
        discountPercentage: 0,
        stock: Math.max(0, originalProduct.stock || 0),
        terjual: originalProduct.terjual || 0,
        avg_rating: originalProduct.avg_rating,
        total_ratings: originalProduct.total_ratings,
        seller_name: originalProduct.seller_name || 'Unknown Seller',
        seller_id: originalProduct.seller_id,
        is_delivery_available: originalProduct.is_delivery_available,
        ...(originalProduct.is_delivery_available && { delivery_fee: originalProduct.delivery_fee }),
        variants: [],
      };
    }

    let discountPercentage = discountedProduct.discountPercentage || 0;
    let finalPrice = discountedProduct.finalPrice || discountedProduct.product_price || 0;
    let stock = Math.max(0, discountedProduct.finalStock || discountedProduct.stock || 0);

    if (originalProduct.variant_id && discountedProduct.variants?.length) {
      const variant = discountedProduct.variants.find((v) => v.id === originalProduct.variant_id);
      if (variant) {
        discountPercentage = variant.applied_discount || 0;
        finalPrice = variant.final_price || originalProduct.product_price || 0;
        stock = Math.max(0, variant.variant_stock || originalProduct.stock || 0);
      }
    }

    return {
      id: originalProduct.id,
      product_name: originalProduct.product_name,
      product_image_url: Array.isArray(originalProduct.product_image_url)
        ? originalProduct.product_image_url
        : [originalProduct.product_image_url || ''],
      product_price: originalProduct.product_price || 0,
      finalPrice,
      discountPercentage,
      stock,
      terjual: originalProduct.terjual || 0,
      avg_rating: originalProduct.avg_rating,
      total_ratings: originalProduct.total_ratings,
      seller_name: originalProduct.seller_name || 'Unknown Seller',
      seller_id: originalProduct.seller_id,
      is_delivery_available: originalProduct.is_delivery_available,
      ...(originalProduct.is_delivery_available && { delivery_fee: originalProduct.delivery_fee }),
      variants: [],
    };
  });
}

async function createEvent(req, res) {
  try {
    const { title, description, start_time, end_time, timezone, categories, min_stock, min_discount } = req.body;
    if (!title || !start_time || !end_time) {
      return res.status(400).json({ message: '❌ title, start_time, end_time wajib' });
    }

    const tz = timezone || 'Asia/Jakarta';
    const startUTC = DateTime.fromISO(start_time, { zone: tz }).toUTC().toISO();
    const endUTC = DateTime.fromISO(end_time, { zone: tz }).toUTC().toISO();

    let banner_url = null;
    if (req.file) {
      const filePath = `events/${uuidv4()}.webp`;
      const webpBuffer = await convertToWebp(req.file.buffer);
      banner_url = await uploadFile({
        bucket: 'event-banners',
        filePath,
        buffer: webpBuffer,
        contentType: 'image/webp',
        upsert: true,
      });
    }

    const insertData: Record<string, any> = { title, description, banner_url, start_time: startUTC, end_time: endUTC };
    if (categories) insertData.categories = Array.isArray(categories) ? categories : [categories];
    if (min_stock) insertData.min_stock = parseInt(min_stock, 10);
    if (min_discount) insertData.min_discount = parseFloat(min_discount);

    const data = await DiscountModel.createEvent(insertData);
    return res.json({ message: '✅ Event berhasil ditambahkan', data });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal simpan event', error: err.message });
  }
}

async function listEvents(_req, res) {
  try {
    const data = await DiscountModel.findAllEvents();
    const now = DateTime.utc();
    const eventsWithStatus = data.map((event) => {
      const start = toUtcDateTime(event.start_time);
      const end = toUtcDateTime(event.end_time);
      let status = 'upcoming';
      if (now >= start && now <= end) status = 'active';
      if (now > end) status = 'ended';
      return { ...event, status };
    });
    return res.json({ message: '✅ Daftar event untuk customer', data: eventsWithStatus });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil event customer', error: err.message });
  }
}

async function getEventById(req, res) {
  try {
    const { eventId } = req.params;
    const event = await DiscountModel.findEventById(eventId);
    if (!event) return res.status(404).json({ message: '❌ Event tidak ditemukan' });

    const eventProducts = await DiscountModel.findEventProductsByEventId(eventId);
    if (!eventProducts.length) {
      return res.json({
        message: '✅ Event ditemukan, tapi tidak ada produk',
        event: { ...event, rules: event.rules || null, products: [] },
      });
    }

    const productIds = [...new Set<any>(eventProducts.map((ep) => ep.product_id))];
    const prodData = await ProductModel.findByIds(productIds).then((rows) => ProductModel.attachSellerAndRatings(rows));
    const enrichedProducts = await attachVariantsStockDiscountWithRealDiscount(prodData);

    const products = enrichedProducts
      .map((product) => {
        const eps = eventProducts.filter((e) => e.product_id === product.id);
        const eventVariants = (product.variants || [])
          .filter((v) => v.discount_source?.includes('event'))
          .map((v) => {
            const ev = eps.find((e) => e.variant_id === v.id);
            return { ...v, event_stock: ev?.event_stock ?? null };
          });
        return { ...product, variants: eventVariants };
      })
      .filter((p) => p.variants.length > 0);

    return res.json({
      message: '✅ Detail event flash sale',
      event: { ...event, rules: event.rules || null, products },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil detail event', error: err.message });
  }
}

async function listCustomerFlashSales(req, res) {
  try {
    const tz = req.query.timezone || req.headers['x-timezone'] || 'Asia/Jakarta';
    const now = DateTime.local().setZone(tz);
    const flashSales = await DiscountModel.findFlashSalesInRange(
      now.startOf('day').toISO(),
      now.endOf('day').toISO()
    );

    const sessions = {
      morning: { label: '00:00 - 12:00', flash_sales: [] },
      afternoon: { label: '12:00 - 18:00', flash_sales: [] },
      evening: { label: '18:00 - 00:00', flash_sales: [] },
    };

    if (!flashSales.length) {
      return res.json({
        message: `✅ Tidak ada flash sale untuk ${now.toISODate()}`,
        date: now.toISODate(),
        current_session: null,
        sessions,
      });
    }

    const fspAll = await DiscountModel.findFlashSaleProductsDetailed(flashSales.map((fs) => fs.id));
    const mapByFs: Record<string, any> = {};
    for (const fsp of fspAll) {
      if (!mapByFs[fsp.flash_sale_id]) mapByFs[fsp.flash_sale_id] = [];
      mapByFs[fsp.flash_sale_id].push(fsp);
    }

    for (const fs of flashSales) {
      const start = toUtcDateTime(fs.start_time).setZone(tz);
      const end = toUtcDateTime(fs.end_time).setZone(tz);
      let status = fs.status;
      if (fs.status === 'active') {
        if (now < start) status = 'upcoming';
        else if (now >= start && now <= end) status = 'ongoing';
        else status = 'ended';
      }

      const products = formatFlashSaleProducts(mapByFs[fs.id] || []);
      const productsWithDiscount = products.length
        ? await attachVariantsStockDiscountWithRealDiscount(
            products.map((p) => ({ ...p, id: p.original_product_id, variants: [] }))
          )
        : [];
      const formattedProducts = mapFormattedFlashSaleProducts(products, productsWithDiscount);
      const entry = { ...fs, display_status: status, products: formattedProducts };

      if (start.hour < 12) sessions.morning.flash_sales.push(entry);
      else if (start.hour < 18) sessions.afternoon.flash_sales.push(entry);
      else sessions.evening.flash_sales.push(entry);
    }

    const currentSession = now.hour < 12 ? 'morning' : now.hour < 18 ? 'afternoon' : 'evening';
    return res.json({
      message: `✅ Flash sale untuk ${now.toISODate()} ditemukan`,
      date: now.toISODate(),
      current_session: currentSession,
      sessions,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getCustomerFlashSaleById(req, res) {
  try {
    const { id } = req.params;
    const tz = req.query.timezone || req.headers['x-timezone'] || 'Asia/Jakarta';
    const now = DateTime.local().setZone(tz);
    const startDay = now.startOf('day');
    const endDay = now.endOf('day');

    const flashSale = await DiscountModel.findFlashSaleById(id);
    if (!flashSale) return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });

    const flashSaleStart = toUtcDateTime(flashSale.start_time).setZone(tz);
    const flashSaleEnd = toUtcDateTime(flashSale.end_time).setZone(tz);
    if (!(flashSaleStart < endDay && flashSaleEnd > startDay)) {
      return res.status(404).json({ message: '❌ Flash sale ini bukan untuk hari ini' });
    }

    const fspRows = await DiscountModel.findFlashSaleProductsDetailed([flashSale.id]);
    const products = formatFlashSaleProducts(fspRows);
    const productsWithDiscount = products.length
      ? await attachVariantsStockDiscountWithRealDiscount(
          products.map((p) => ({ ...p, id: p.original_product_id, variants: [] }))
        )
      : [];

    let status = flashSale.status;
    if (flashSale.status === 'active') {
      if (now < flashSaleStart) status = 'upcoming';
      else if (now >= flashSaleStart && now <= flashSaleEnd) status = 'ongoing';
      else status = 'ended';
    }
    const session = flashSaleStart.hour < 12 ? 'morning' : flashSaleStart.hour < 18 ? 'afternoon' : 'evening';

    return res.json({
      message: '✅ Detail flash sale ditemukan',
      date: now.toISODate(),
      flash_sale: {
        ...flashSale,
        display_status: status,
        session,
        products: mapFormattedFlashSaleProducts(products, productsWithDiscount),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getLegacyFlashSaleById(req, res) {
  try {
    const { id } = req.params;
    const tz = req.query.timezone || req.headers['x-timezone'] || 'Asia/Jakarta';
    const now = DateTime.local().setZone(tz);
    const startDay = now.startOf('day');
    const endDay = now.endOf('day');

    const flashSale = await DiscountModel.findFlashSaleById(id);
    if (!flashSale) return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });

    const flashSaleStart = toUtcDateTime(flashSale.start_time).setZone(tz);
    const flashSaleEnd = toUtcDateTime(flashSale.end_time).setZone(tz);
    if (!(flashSaleStart < endDay && flashSaleEnd > startDay)) {
      return res.status(404).json({ message: '❌ Flash sale ini bukan untuk hari ini' });
    }

    const product = flashSale.product_id ? await ProductModel.findById(flashSale.product_id) : null;
    if (!product) return res.status(500).json({ message: '❌ Gagal mengambil produk flash sale' });

    const variants = await ProductModel.findVariantsByProductIds([product.id]);
    const avgRating = product.ratings?.length
      ? Number((product.ratings.reduce((acc, r) => acc + r.rating, 0) / product.ratings.length).toFixed(2))
      : null;
    const totalRatings = product.ratings?.length || 0;
    const seller = product.seller || product.sellers || {};

    const products = variants.length
      ? variants.map((v) => ({
          id: `${product.id}-${v.id}`,
          original_product_id: product.id,
          product_name: `${product.product_name} (${v.variant_name || 'Default Variant'})`,
          product_image_url: v.variant_image_url || product.product_image_url || [],
          product_price: v.variant_price || product.product_price || 0,
          stock: v.variant_stock || product.stock || 0,
          terjual: product.terjual || 0,
          avg_rating: avgRating,
          total_ratings: totalRatings,
          seller_name: seller.name || 'Unknown Seller',
          seller_id: seller.id || null,
          variant_id: v.id,
          is_delivery_available: Boolean(seller.is_delivery_available),
          ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
        }))
      : [
          {
            id: product.id,
            original_product_id: product.id,
            product_name: product.product_name,
            product_image_url: product.product_image_url || [],
            product_price: product.product_price || 0,
            stock: product.stock || 0,
            terjual: product.terjual || 0,
            avg_rating: avgRating,
            total_ratings: totalRatings,
            seller_name: seller.name || 'Unknown Seller',
            seller_id: seller.id || null,
            variant_id: null,
            is_delivery_available: Boolean(seller.is_delivery_available),
            ...(seller.is_delivery_available && { delivery_fee: seller.delivery_fee }),
          },
        ];

    const productsWithDiscount = await attachVariantsStockDiscountWithRealDiscount(
      products.map((p) => ({ ...p, id: p.original_product_id, variants: [] }))
    );
    const formattedProduct = mapFormattedFlashSaleProducts(products, productsWithDiscount)[0] || null;

    let status = flashSale.status;
    if (flashSale.status === 'active') {
      if (now < flashSaleStart) status = 'upcoming';
      else if (now >= flashSaleStart && now <= flashSaleEnd) status = 'ongoing';
      else status = 'ended';
    }
    const session = flashSaleStart.hour < 12 ? 'morning' : flashSaleStart.hour < 18 ? 'afternoon' : 'evening';

    return res.json({
      message: '✅ Detail flash sale',
      date: now.toISODate(),
      flash_sale: { ...flashSale, display_status: status, session, product: formattedProduct },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

module.exports = {
  createEvent,
  getCustomerFlashSaleById,
  getEventById,
  getLegacyFlashSaleById,
  listCustomerFlashSales,
  listEvents,
};
