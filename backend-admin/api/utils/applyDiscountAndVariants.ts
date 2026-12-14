const { DateTime } = require('luxon');
const ProductModel = require('../models/ProductModel');
const DiscountModel = require('../models/DiscountModel');

function applyDiscount(price, discountPercentage) {
  return Math.round(Number(price) * (1 - Number(discountPercentage) / 100));
}

function toUtcDateTime(val) {
  if (!val) return DateTime.invalid('empty');
  if (val instanceof Date) return DateTime.fromJSDate(val).toUTC();
  const iso = DateTime.fromISO(String(val), { zone: 'utc' });
  if (iso.isValid) return iso.toUTC();
  return DateTime.fromJSDate(new Date(val)).toUTC();
}

async function attachVariantsStockDiscountWithRealDiscount(products) {
  if (!products.length) return [];

  const now = DateTime.utc();
  const productIds = products.map((p) => p.id);

  const [variants, eventProducts, flashSaleProducts, storeDiscountItems] = await Promise.all([
    ProductModel.findVariantsByProductIds(productIds),
    DiscountModel.findEventProductsByProductIds(productIds),
    DiscountModel.findFlashSaleProductsByProductIds(productIds),
    DiscountModel.findStoreDiscountItemsByProductIds(productIds),
  ]);

  const eventIds = [...new Set<any>(eventProducts.map((e) => e.event_id))];
  const flashSaleIds = [...new Set<any>(flashSaleProducts.map((f) => f.flash_sale_id))];

  const [events, flashSales] = await Promise.all([
    DiscountModel.findEventsByIds(eventIds),
    DiscountModel.findFlashSalesByIds(flashSaleIds),
  ]);

  const eventMap = Object.fromEntries(events.map((e) => [e.id, e]));
  const flashSaleMap = Object.fromEntries(flashSales.map((f) => [f.id, f]));

  const calcDiscountAndStock = (productId, variantId = null) => {
    const activeDiscounts = { flash_sale: null, event: null, store_discount: null };
    let totalStock = 0;

    eventProducts
      .filter((ep) => ep.product_id === productId && (!variantId || ep.variant_id === variantId))
      .forEach((ep) => {
        const event = eventMap[ep.event_id];
        if (!event) return;
        const start = toUtcDateTime(event.start_time);
        const end = toUtcDateTime(event.end_time);
        if (start <= now && end >= now && ep.event_stock !== null && ep.event_stock > 0) {
          totalStock += ep.event_stock;
          activeDiscounts.event = {
            discount: ep.event_discount,
            source: 'event',
            details: { ...event, discount: ep.event_discount },
          };
        }
      });

    flashSaleProducts
      .filter((fp) => fp.product_id === productId && (!variantId || fp.variant_id === variantId))
      .forEach((fsp) => {
        const flashSale = flashSaleMap[fsp.flash_sale_id];
        if (!flashSale || flashSale.status === 'disabled') return;
        const start = toUtcDateTime(flashSale.start_time);
        const end = toUtcDateTime(flashSale.end_time);
        if (flashSale.status === 'active' && start <= now && end >= now && fsp.flash_stock !== null && fsp.flash_stock > 0) {
          totalStock += fsp.flash_stock;
          activeDiscounts.flash_sale = {
            discount: fsp.discount_percentage,
            source: 'flash_sale',
            details: { ...flashSale, discount: fsp.discount_percentage },
          };
        }
      });

    const matched =
      (variantId && storeDiscountItems.find((i) => i.product_id === productId && i.variant_id === variantId)) ||
      storeDiscountItems.find((i) => i.product_id === productId && i.variant_id === null);
    if (matched?.store_discounts) {
      const sd = matched.store_discounts;
      const start = toUtcDateTime(sd.start_time);
      const end = toUtcDateTime(sd.end_time);
      if (start <= now && end >= now && matched.stock !== null && matched.stock > 0) {
        totalStock += matched.stock;
        activeDiscounts.store_discount = {
          discount: matched.discount_percentage,
          source: 'store_discount',
          details: { ...sd, discount: matched.discount_percentage },
        };
      }
    }

    const applied = activeDiscounts.flash_sale || activeDiscounts.event || activeDiscounts.store_discount;
    return {
      discountPercentage: applied ? applied.discount : 0,
      sources: applied ? [applied.source] : [],
      details: applied ? applied.details : {},
      totalStock,
    };
  };

  return products.map((product) => {
    const productVariants = variants.filter((v) => v.product_id === product.id);
    if (productVariants.length === 0) {
      const discountAndStock = calcDiscountAndStock(product.id);
      const totalStock = (product.stock || 0) + discountAndStock.totalStock;
      return {
        ...product,
        stock: totalStock > 0 ? totalStock : 0,
        variants: [],
        finalPrice: applyDiscount(product.product_price, discountAndStock.discountPercentage),
        discountPercentage: discountAndStock.discountPercentage,
        discountSource: discountAndStock.sources,
        discountDetails: discountAndStock.details,
      };
    }

    const variantsWithDiscount = productVariants.map((v) => {
      const discountAndStock = calcDiscountAndStock(product.id, v.id);
      const finalPrice = applyDiscount(v.variant_price, discountAndStock.discountPercentage);
      const totalStock = (v.variant_stock || 0) + discountAndStock.totalStock;
      return {
        id: v.id,
        variant_name: v.variant_name,
        variant_price: v.variant_price,
        variant_image_url: v.variant_image_url,
        variant_stock: totalStock > 0 ? totalStock : 0,
        original_price: v.variant_price,
        final_price: finalPrice,
        applied_discount: discountAndStock.discountPercentage,
        discount_source: discountAndStock.sources,
        discount_details: discountAndStock.details,
      };
    });

    return {
      ...product,
      variants: variantsWithDiscount,
      stock: product.stock,
    };
  });
}

module.exports = {
  applyDiscount,
  attachVariantsStockDiscountWithRealDiscount,
  toUtcDateTime,
};
