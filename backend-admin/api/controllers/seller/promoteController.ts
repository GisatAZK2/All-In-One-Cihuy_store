const { DateTime } = require('luxon');
const DiscountModel = require('../../models/DiscountModel');
const ProductModel = require('../../models/ProductModel');
const SellerModel = require('../../models/SellerModel');
const { getProviderName } = require('../../database/provider');
const { parseJson } = require('../../database/sqlUtils');
const { attachVariantsStockDiscountWithRealDiscount } = require('../../utils/applyDiscountAndVariants');
const { parseSellerCookie } = require('../../utils/sessionHelper');

function parseCompositeProductId(rawId) {
  if (!rawId || typeof rawId !== 'string') return { productId: rawId, variantId: null };
  if (rawId.length === 73 && rawId[36] === '-') {
    return { productId: rawId.substring(0, 36), variantId: rawId.substring(37) };
  }
  if (rawId.includes('|')) {
    const [productId, variantId] = rawId.split('|');
    return { productId, variantId: variantId || null };
  }
  return { productId: rawId, variantId: null };
}

function normalizeImageFirst(raw, fallback = null) {
  if (!raw) return fallback;
  if (Array.isArray(raw)) return raw[0] || fallback;
  return raw;
}

function normalizeEventCategories(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    const out = [];
    for (const item of raw) {
      if (typeof item === 'string') {
        try {
          const parsed = JSON.parse(item);
          if (Array.isArray(parsed)) out.push(...parsed);
          else out.push(item);
        } catch {
          out.push(item);
        }
      } else if (item != null) {
        out.push(item);
      }
    }
    return out;
  }
  if (typeof raw === 'string') {
    const parsed = parseJson(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }
  return [];
}

function requireSeller(req, res, next) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }
  req.seller_id = sellerInfo.id;
  req.sellerInfo = sellerInfo;
  return next();
}

// ===== STORE DISCOUNT =====

async function createStoreDiscount(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const { name, start_time, end_time, timezone, items } = req.body;
  if (!name || !items?.length || !start_time || !end_time) {
    return res.status(400).json({ message: '❌ name, start_time, end_time & items wajib diisi' });
  }

  const tz = timezone || 'Asia/Jakarta';
  const startUTC = DateTime.fromISO(start_time, { zone: tz }).toUTC().toISO();
  const endUTC = DateTime.fromISO(end_time, { zone: tz }).toUTC().toISO();

  try {
    const storeDiscount = await DiscountModel.createStoreDiscount({
      store_id: sellerInfo.id,
      name,
      start_time: startUTC,
      end_time: endUTC,
    });

    const discountItemRows = [];
    for (const item of items) {
      if (item.variants?.length) {
        for (const variant of item.variants) {
          await ProductModel.decrementVariantStock(variant.variant_id, variant.stock);
          discountItemRows.push({
            discount_id: storeDiscount.id,
            product_id: item.product_id,
            variant_id: variant.variant_id,
            stock: variant.stock,
            discount_percentage: variant.discount_percentage,
          });
        }
      } else {
        await ProductModel.decrementProductStock(item.product_id, item.stock);
        discountItemRows.push({
          discount_id: storeDiscount.id,
          product_id: item.product_id,
          variant_id: null,
          stock: item.stock,
          discount_percentage: item.discount_percentage,
        });
      }
    }

    if (discountItemRows.length > 0) {
      await DiscountModel.createStoreDiscountItems(discountItemRows);
    }

    return res.json({
      message: '✅ Diskon toko berhasil dibuat',
      store_discount: storeDiscount,
    });
  } catch (err) {
    console.error('❌ Error create discount:', err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function getAvailableStoreDiscountProducts(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ error: '❌ Harus login sebagai seller' });
    }

    const sellerData = await SellerModel.findById(sellerInfo.id);
    if (!sellerData) {
      return res.status(404).json({ error: '❌ Seller tidak ditemukan' });
    }

    const sellerName = sellerData.name;
    const [discountItems, allProducts] = await Promise.all([
      DiscountModel.findAllStoreDiscountItemsDetailed(),
      ProductModel.findBySellerId(sellerInfo.id),
    ]);

    const grouped = discountItems.reduce((acc, item) => {
      if (!item.products || item.products.seller_name !== sellerName) return acc;

      const existing = acc.find((p) => p.product_id === item.product_id);
      const productImage = normalizeImageFirst(item.products.product_image_url, null);

      const variantData = item.variant_id
        ? {
            variant_id: item.variant_id,
            store_discount_stock: null,
            stock_asli: item.product_variants?.variant_stock ?? null,
            discount_percentage: null,
            is_on_discount: false,
            variant_data: item.product_variants
              ? {
                  variant_name: item.product_variants.variant_name,
                  variant_stock: item.product_variants.variant_stock,
                  variant_image_url: item.product_variants.variant_image_url || null,
                }
              : null,
          }
        : null;

      if (existing) {
        if (variantData && !existing.variants.some((v) => v.variant_id === variantData.variant_id)) {
          existing.variants.push(variantData);
        }
      } else {
        const baseProduct: any = {
          product_id: item.product_id,
          product_data: {
            product_name: item.products.product_name,
            product_description: item.products.product_description,
            seller_name: sellerName,
            product_image_url: productImage,
            is_on_discount: false,
          },
          discount_percentage: null,
          variants: variantData ? [variantData] : [],
        };

        if (!item.variant_id) {
          baseProduct.product_data.store_discount_stock = null;
          baseProduct.product_data.stock_asli = item.products.stock ?? null;
        }
        acc.push(baseProduct);
      }

      return acc;
    }, []);

    const productIds = allProducts.map((p) => p.id);
    const allVariants = productIds.length ? await ProductModel.findVariantsByProductIds(productIds) : [];
    const variantsByProduct = new Map<any, any>();
    for (const v of allVariants) {
      if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
      variantsByProduct.get(v.product_id).push(v);
    }

    const mergedProducts = allProducts.map((prod) => {
      const prodVariants = variantsByProduct.get(prod.id) || [];
      const found = grouped.find((g) => g.product_id === prod.id);
      const productImage = normalizeImageFirst(prod.product_image_url, null);

      if (found) {
        found.variants = prodVariants.map((v) => {
          const existingVar = found.variants.find((fv) => fv.variant_id === v.id);
          if (existingVar) return existingVar;
          return {
            variant_id: v.id,
            stock_asli: v.variant_stock,
            discount_percentage: null,
            is_on_discount: false,
            variant_data: {
              variant_name: v.variant_name,
              variant_stock: v.variant_stock,
              variant_image_url: v.variant_image_url || null,
            },
          };
        });

        if (found.variants.length > 0) {
          delete found.product_data.store_discount_stock;
          delete found.product_data.stock_asli;
        }
        return found;
      }

      const variants = prodVariants.map((v) => ({
        variant_id: v.id,
        stock_asli: v.variant_stock,
        discount_percentage: null,
        is_on_discount: false,
        variant_data: {
          variant_name: v.variant_name,
          variant_stock: v.variant_stock,
          variant_image_url: v.variant_image_url || null,
        },
      }));

      const productData: Record<string, any> = {
        product_name: prod.product_name,
        product_description: prod.product_description,
        seller_name: sellerName,
        product_image_url: productImage,
        is_on_discount: false,
      };
      if (!variants.length) {
        productData.stock_asli = prod.stock;
      }

      return {
        product_id: prod.id,
        product_data: productData,
        discount_percentage: null,
        variants,
      };
    });

    return res.json({
      message: '✅ Semua produk store_discount (is_on_discount diset false)',
      items: mergedProducts,
    });
  } catch (err) {
    console.error('❌ Server error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getAllStoreDiscounts(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  try {
    const storeDiscounts = await DiscountModel.findStoreDiscountsByStoreId(sellerInfo.id);
    return res.json({
      message: '✅ Semua diskon toko berhasil diambil',
      data: storeDiscounts,
    });
  } catch (err) {
    console.error('❌ Error get seller discounts lite:', err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function getStoreDiscountById(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const { id } = req.params;

  try {
    const discount = await DiscountModel.findStoreDiscountById(id, sellerInfo.id);
    if (!discount) {
      return res.status(404).json({ message: '❌ Diskon tidak ditemukan' });
    }

    const rawItems = await DiscountModel.findStoreDiscountItemsByDiscountId(discount.id);
    const productIds = [...new Set<any>(rawItems.map((i) => i.product_id).filter(Boolean))];
    const variantIds = [...new Set<any>(rawItems.map((i) => i.variant_id).filter(Boolean))];

    const [products, variants] = await Promise.all([
      ProductModel.findByIds(productIds, ['id', 'product_name', 'product_image_url', 'stock']),
      ProductModel.findVariantsByIds(variantIds),
    ]);

    const productsMap = new Map<any, any>(products.map((p) => [p.id, p]));
    const variantsMap = new Map<any, any>(variants.map((v) => [v.id, v]));
    const fallbackImage = '/images/fallback-placeholder.png';

    const mappedItems = rawItems.map((item) => {
      const prod = productsMap.get(item.product_id);
      const pv = item.variant_id ? variantsMap.get(item.variant_id) : null;

      let finalImage = fallbackImage;
      if (pv?.variant_image_url) {
        finalImage = pv.variant_image_url;
      } else if (prod?.product_image_url) {
        finalImage = normalizeImageFirst(prod.product_image_url, fallbackImage);
      }

      let finalProductName = prod?.product_name || '';
      if (pv?.variant_name) {
        finalProductName = `${prod?.product_name || ''} - ${pv.variant_name}`;
      }

      const finalStock = pv?.variant_stock ?? prod?.stock ?? 0;
      const effectiveProductId = item.variant_id ? `${item.product_id}-${item.variant_id}` : item.product_id;

      return {
        id: item.id,
        product_id: effectiveProductId,
        variant_id: item.variant_id,
        store_discount_stock: item.stock,
        discount_percentage: item.discount_percentage,
        products: {
          id: item.product_id,
          product_name: finalProductName,
          product_image_url: finalImage,
          stock: finalStock,
        },
      };
    });

    const seen = new Set<any>();
    const items = mappedItems.filter((item) => {
      const originalKey = `${item.products.id}-${item.variant_id || 'no_variant'}`;
      if (seen.has(originalKey)) return false;
      seen.add(originalKey);
      return true;
    });

    return res.json({
      message: '✅ Diskon berhasil diambil',
      data: {
        ...discount,
        items,
      },
    });
  } catch (err) {
    console.error('❌ Error get discount by id:', err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function duplicateStoreDiscount(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const { newName, newStartTime, newEndTime, timezone } = req.body;
  const tz = timezone || 'Asia/Jakarta';
  const startUTC = DateTime.fromISO(newStartTime, { zone: tz }).toUTC().toISO();
  const endUTC = DateTime.fromISO(newEndTime, { zone: tz }).toUTC().toISO();

  try {
    const oldDiscount = await DiscountModel.findStoreDiscountById(req.params.id);
    if (!oldDiscount) {
      return res.status(404).json({ message: '❌ Diskon lama tidak ditemukan' });
    }

    const newDiscount = await DiscountModel.createStoreDiscount({
      store_id: sellerInfo.id,
      name: newName || oldDiscount.name,
      start_time: startUTC,
      end_time: endUTC,
    });

    const items = await DiscountModel.findStoreDiscountItemsByDiscountId(oldDiscount.id);
    if (items.length > 0) {
      await DiscountModel.createStoreDiscountItems(
        items.map((item) => ({
          discount_id: newDiscount.id,
          product_id: item.product_id,
          variant_id: item.variant_id,
          stock: item.stock,
          discount_percentage: item.discount_percentage,
        }))
      );
    }

    return res.json({ message: '✅ Diskon berhasil diduplikasi', store_discount: newDiscount });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function editStoreDiscount(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const { items = [] } = req.body;

  try {
    for (const item of items) {
      const { productId, variantId } = parseCompositeProductId(item.product_id);
      const existing = await DiscountModel.findStoreDiscountItem({
        discountId: req.params.id,
        productId,
        variantId,
      });

      if (!existing) {
        console.warn(`Item not found for product_id: ${productId}, variant_id: ${variantId}`);
        continue;
      }

      const diff = (item.stock ?? existing.stock) - existing.stock;
      if (diff > 0) {
        if (variantId) await ProductModel.decrementVariantStock(variantId, diff);
        else await ProductModel.decrementProductStock(productId, diff);
      } else if (diff < 0) {
        const restore = Math.abs(diff);
        if (variantId) await ProductModel.incrementVariantStock(variantId, restore);
        else await ProductModel.incrementProductStock(productId, restore);
      }

      await DiscountModel.updateStoreDiscountItemById(existing.id, {
        stock: item.stock ?? existing.stock,
        discount_percentage: item.discount_percentage ?? existing.discount_percentage,
      });
    }

    return res.json({ message: '✅ Diskon berhasil diperbarui' });
  } catch (err) {
    console.error('❌ Error edit discount:', err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function deleteStoreDiscount(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const { product_id } = req.query;

  try {
    if (product_id) {
      const { productId, variantId } = parseCompositeProductId(product_id);
      const itemToDelete = await DiscountModel.findStoreDiscountItem({
        discountId: req.params.id,
        productId,
        variantId,
      });

      if (itemToDelete) {
        const qty = itemToDelete.stock || 0;
        if (variantId) await ProductModel.incrementVariantStock(variantId, qty);
        else await ProductModel.incrementProductStock(productId, qty);
      }

      await DiscountModel.deleteStoreDiscountItems({
        discountId: req.params.id,
        productId,
        variantId,
      });

      return res.json({
        message: `✅ Item ${productId}${variantId ? ` varian ${variantId}` : ''} berhasil dihapus dari diskon`,
      });
    }

    const allItems = await DiscountModel.findStoreDiscountItemsByDiscountId(req.params.id);
    for (const item of allItems) {
      if (item.variant_id) await ProductModel.incrementVariantStock(item.variant_id, item.stock || 0);
      else await ProductModel.incrementProductStock(item.product_id, item.stock || 0);
    }

    await DiscountModel.deleteStoreDiscountItems({ discountId: req.params.id });
    await DiscountModel.deleteStoreDiscountById(req.params.id);

    return res.json({ message: '✅ Diskon berhasil dihapus dan stok dikembalikan' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

// ===== FLASH SALE =====

async function registerFlashSale(req, res) {
  try {
    const { flash_sale_id, name, start_time, end_time, timezone, items } = req.body;
    const seller_id = req.seller_id;

    if (!items || !Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: '❌ items wajib diisi' });
    }

    let flashSaleId;
    if (flash_sale_id) {
      const flashSale = await DiscountModel.findFlashSaleById(flash_sale_id);
      if (!flashSale) {
        return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });
      }
      if (flashSale.status === 'disabled') {
        return res.status(400).json({ message: '❌ Flash sale ini sedang tidak aktif (disabled)' });
      }
      flashSaleId = flashSale.id;
    } else {
      if (!name || !start_time || !end_time || !timezone) {
        return res.status(400).json({
          message: '❌ name, start_time, end_time & timezone wajib diisi untuk flash sale baru',
        });
      }
      const flashSale = await DiscountModel.createFlashSale({
        name,
        start_time,
        end_time,
        timezone,
        status: 'enabled',
      });
      flashSaleId = flashSale.id;
    }

    const existingProducts = await DiscountModel.findFlashSaleProductsByFilter({ flashSaleId });
    const existingSet = new Set<any>(
      existingProducts.map((p) => `${p.product_id}-${p.variant_id ?? 'no-variant'}`)
    );

    const rows = [];

    for (const item of items) {
      if (item.variants && Array.isArray(item.variants) && item.variants.length > 0) {
        for (const v of item.variants) {
          if (!v.variant_id || v.stock === undefined || v.discount_percentage === undefined) {
            return res.status(400).json({
              message: `❌ Variant untuk product ${item.product_id} wajib memiliki variant_id, stock & discount_percentage`,
            });
          }

          const key = `${item.product_id}-${v.variant_id}`;
          if (existingSet.has(key)) {
            return res.status(400).json({
              message: `❌ Produk ${item.product_id} (variant ${v.variant_id}) sudah terdaftar di flash sale ini`,
            });
          }

          const variant = await ProductModel.findVariantById(v.variant_id);
          if (!variant) continue;
          if (variant.variant_stock !== null && variant.variant_stock - v.stock < 0) {
            return res.status(400).json({
              message: `❌ Stock variant ${v.variant_id} untuk product ${item.product_id} tidak mencukupi`,
            });
          }

          await ProductModel.decrementVariantStock(v.variant_id, v.stock);
          rows.push({
            seller_id,
            flash_sale_id: flashSaleId,
            product_id: item.product_id,
            variant_id: v.variant_id,
            flash_stock: v.stock,
            discount_percentage: v.discount_percentage,
          });
          existingSet.add(key);
        }
      } else {
        if (item.stock === undefined || item.discount_percentage === undefined) {
          return res.status(400).json({
            message: `❌ Produk ${item.product_id} wajib memiliki stock & discount_percentage`,
          });
        }

        const key = `${item.product_id}-no-variant`;
        if (existingSet.has(key)) {
          return res.status(400).json({
            message: `❌ Produk ${item.product_id} sudah terdaftar di flash sale ini`,
          });
        }

        const product = await ProductModel.findById(item.product_id);
        if (!product) continue;
        if (product.stock !== null && product.stock - item.stock < 0) {
          return res.status(400).json({
            message: `❌ Stock produk ${item.product_id} tidak mencukupi`,
          });
        }

        await ProductModel.decrementProductStock(item.product_id, item.stock);
        rows.push({
          seller_id,
          flash_sale_id: flashSaleId,
          product_id: item.product_id,
          variant_id: null,
          flash_stock: item.stock,
          discount_percentage: item.discount_percentage,
        });
        existingSet.add(key);
      }
    }

    if (!rows.length) {
      return res.status(400).json({ message: '❌ Tidak ada produk valid untuk ditambahkan' });
    }

    await DiscountModel.createFlashSaleProducts(rows);

    return res.json({
      message: '✅ Flash sale berhasil dibuat / produk didaftarkan',
      flash_sale_id: flashSaleId,
      items: rows,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getFlashSaleDateList(req, res) {
  try {
    const now = DateTime.now().setZone('Asia/Jakarta');
    const todayStart = now.startOf('day').toISO();

    const flashSales = await DiscountModel.findFlashSalesInRange(todayStart);

    const toDt = (val) =>
      val instanceof Date
        ? DateTime.fromJSDate(val).setZone('Asia/Jakarta')
        : DateTime.fromISO(String(val)).setZone('Asia/Jakarta');

    const getSession = (dateVal) => {
      const hour = toDt(dateVal).hour;
      if (hour < 12) return 'pagi';
      if (hour < 18) return 'siang';
      return 'malam';
    };

    const getTag = (startVal, endVal) => {
      const start = toDt(startVal);
      const end = toDt(endVal);
      if (now >= start && now <= end) return 'ongoing';
      if (now > end) return 'ended';
      return 'upcoming';
    };

    const grouped: Record<string, any> = {};
    flashSales.forEach((fs) => {
      const dt = toDt(fs.start_time);
      const dateKey = dt.toFormat('yyyy-MM-dd');
      const session = getSession(fs.start_time);

      if (!grouped[dateKey]) grouped[dateKey] = { pagi: [], siang: [], malam: [] };
      grouped[dateKey][session].push({
        ...fs,
        tag: getTag(fs.start_time, fs.end_time),
      });
    });

    return res.json({
      message: `✅ ${flashSales.length} flash sale ditemukan`,
      items: grouped,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function getSellerFlashSalesList(req, res) {
  try {
    const flashSaleProductsRaw = await DiscountModel.findFlashSaleProductsByFilter({
      sellerId: req.seller_id,
    });

    if (!flashSaleProductsRaw.length) {
      return res.json({ message: '✅ Tidak ada flash sale', data: [] });
    }

    const flashSaleIds = [...new Set<any>(flashSaleProductsRaw.map((p) => p.flash_sale_id))];
    const flashSales = await DiscountModel.findFlashSalesByIds(flashSaleIds);

    const now = new Date();
    const result = flashSales.map((fs) => {
      const start = new Date(fs.start_time);
      const end = new Date(fs.end_time);
      let tag = 'upcoming';
      if (now >= start && now <= end) tag = 'ongoing';
      else if (now > end) tag = 'ended';

      return {
        id: fs.id,
        name: fs.name,
        start_time: fs.start_time,
        end_time: fs.end_time,
        timezone: fs.timezone,
        status: fs.status,
        tag,
      };
    });

    return res.json({ message: '✅ Daftar flash sale seller', data: result });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getFlashSaleDetail(req, res) {
  try {
    const seller_id = req.seller_id;
    const flashSaleId = req.params.id;

    const flashSale = await DiscountModel.findFlashSaleById(flashSaleId);
    if (!flashSale) {
      return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });
    }

    const flashSaleProducts = await DiscountModel.findFlashSaleProductsByFilter({
      flashSaleId,
      sellerId: seller_id,
    });

    const productIds = [...new Set<any>(flashSaleProducts.map((p) => p.product_id))];
    const productsRaw = await ProductModel.findByIds(productIds);
    const enrichedProducts = await attachVariantsStockDiscountWithRealDiscount(productsRaw);

    const productsWithVariants = enrichedProducts.map((prod) => {
      const relatedFSP = flashSaleProducts.filter((fsp) => fsp.product_id === prod.id);
      if (!prod.variants.length) {
        return {
          product: {
            id: prod.id,
            name: prod.product_name,
            image_url: prod.product_image_url || null,
          },
          variants: [],
          price_before: prod.product_price,
          discount_percentage: prod.discountPercentage,
          price_after: prod.finalPrice,
        };
      }

      const variants = prod.variants.map((v) => {
        const inFlashSale = relatedFSP.some((fsp) => fsp.variant_id === v.id);
        return {
          id: v.id,
          name: v.variant_name,
          image_url: v.variant_image_url || null,
          in_flash_sale: inFlashSale,
          price_before: v.original_price,
          discount_percentage: inFlashSale ? v.applied_discount : 0,
          price_after: v.final_price,
        };
      });

      return {
        product: {
          id: prod.id,
          name: prod.product_name,
          image_url: prod.product_image_url || null,
        },
        price_before: Math.min(...variants.map((v) => v.price_before)),
        discount_percentage: Math.max(...variants.map((v) => v.discount_percentage)),
        price_after: Math.min(...variants.map((v) => v.price_after)),
        variants,
      };
    });

    return res.json({
      message: '✅ Detail flash sale',
      data: {
        ...flashSale,
        products: productsWithVariants,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getFlashSaleAvailableProducts(req, res) {
  try {
    const seller_id = req.seller_id;
    const flash_sale_id = req.params.id;

    const flashSale = await DiscountModel.findFlashSaleById(flash_sale_id);
    if (!flashSale) {
      return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });
    }

    const [usedProducts, products] = await Promise.all([
      DiscountModel.findFlashSaleProductsByFilter({ flashSaleId: flash_sale_id, sellerId: seller_id }),
      ProductModel.findBySellerId(seller_id),
    ]);

    const usedMap = new Map<any, any>(
      usedProducts.map((p) => [`${p.product_id}-${p.variant_id ?? 'no-variant'}`, true])
    );

    const productIds = products.map((p) => p.id);
    const allVariants = productIds.length ? await ProductModel.findVariantsByProductIds(productIds) : [];
    const variantsByProduct = new Map<any, any>();
    for (const v of allVariants) {
      if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
      variantsByProduct.get(v.product_id).push(v);
    }

    const formattedProducts = products.map((prod) => {
      const prodVariants = variantsByProduct.get(prod.id) || [];
      if (!prodVariants.length) {
        return {
          id: prod.id,
          product_name: prod.product_name,
          product_image_url: normalizeImageFirst(prod.product_image_url, null),
          stock: prod.stock,
          product_price: prod.product_price,
          in_flash_sale: usedMap.has(`${prod.id}-no-variant`),
          variant_mode: false,
          variants: [],
        };
      }

      return {
        id: prod.id,
        product_name: prod.product_name,
        product_image_url: normalizeImageFirst(prod.product_image_url, null),
        stock: prod.stock,
        product_price: prod.product_price,
        in_flash_sale: false,
        variant_mode: true,
        variants: prodVariants.map((v) => ({
          id: v.id,
          variant_name: v.variant_name,
          variant_image_url: v.variant_image_url,
          variant_stock: v.variant_stock,
          in_flash_sale: usedMap.has(`${prod.id}-${v.id}`),
        })),
      };
    });

    return res.json({ data: { items: formattedProducts } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function updateFlashSaleProducts(req, res) {
  try {
    const { id: flash_sale_id } = req.params;
    const { items } = req.body;
    const seller_id = req.seller_id;

    if (!items || !Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: '❌ items wajib diisi' });
    }

    const flashSale = await DiscountModel.findFlashSaleById(flash_sale_id);
    if (!flashSale) {
      return res.status(404).json({ message: '❌ Flash sale tidak ditemukan' });
    }
    if (flashSale.status === 'disabled') {
      return res.status(400).json({ message: '❌ Flash sale sedang tidak aktif (disabled)' });
    }

    const existingProducts = await DiscountModel.findFlashSaleProductsByFilter({
      flashSaleId: flash_sale_id,
    });
    const existingMap = new Map<any, any>(
      existingProducts.map((p) => [`${p.product_id}-${p.variant_id ?? 'no-variant'}`, p])
    );

    const rowsToInsert = [];
    const rowsToUpdate = [];

    for (const item of items) {
      if (item.variants && Array.isArray(item.variants) && item.variants.length > 0) {
        for (const v of item.variants) {
          if (!v.variant_id || v.stock === undefined || v.discount_percentage === undefined) {
            return res.status(400).json({
              message: `❌ Variant untuk product ${item.product_id} wajib ada variant_id, stock & discount_percentage`,
            });
          }
          if (v.stock <= 0) {
            return res.status(400).json({ message: `❌ Stock untuk variant ${v.variant_id} tidak boleh 0` });
          }

          const key = `${item.product_id}-${v.variant_id}`;
          const existing = existingMap.get(key);
          const variant = await ProductModel.findVariantById(v.variant_id);
          if (!variant) continue;

          if (existing) {
            const diff = v.stock - existing.flash_stock;
            if (diff > 0) {
              if (variant.variant_stock !== null && variant.variant_stock - diff < 0) {
                return res.status(400).json({ message: `❌ Stok variant ${v.variant_id} tidak mencukupi untuk update` });
              }
              await ProductModel.decrementVariantStock(v.variant_id, diff);
            } else if (diff < 0) {
              await ProductModel.incrementVariantStock(v.variant_id, Math.abs(diff));
            }
            rowsToUpdate.push({
              id: existing.id,
              flash_stock: v.stock,
              discount_percentage: v.discount_percentage,
            });
          } else {
            if (variant.variant_stock !== null && variant.variant_stock < v.stock) {
              return res.status(400).json({ message: `❌ Stok variant ${v.variant_id} tidak mencukupi` });
            }
            await ProductModel.decrementVariantStock(v.variant_id, v.stock);
            rowsToInsert.push({
              seller_id,
              flash_sale_id,
              product_id: item.product_id,
              variant_id: v.variant_id,
              flash_stock: v.stock,
              discount_percentage: v.discount_percentage,
            });
          }
        }
      } else {
        if (item.stock === undefined || item.discount_percentage === undefined) {
          return res.status(400).json({
            message: `❌ Produk ${item.product_id} wajib punya stock & discount_percentage`,
          });
        }
        if (item.stock <= 0) {
          return res.status(400).json({ message: `❌ Stock untuk produk ${item.product_id} tidak boleh 0` });
        }

        const key = `${item.product_id}-no-variant`;
        const existing = existingMap.get(key);
        const product = await ProductModel.findById(item.product_id);
        if (!product) continue;

        if (existing) {
          const diff = item.stock - existing.flash_stock;
          if (diff > 0) {
            if (product.stock !== null && product.stock - diff < 0) {
              return res.status(400).json({ message: `❌ Stok produk ${item.product_id} tidak mencukupi untuk update` });
            }
            await ProductModel.decrementProductStock(item.product_id, diff);
          } else if (diff < 0) {
            await ProductModel.incrementProductStock(item.product_id, Math.abs(diff));
          }
          rowsToUpdate.push({
            id: existing.id,
            flash_stock: item.stock,
            discount_percentage: item.discount_percentage,
          });
        } else {
          if (product.stock !== null && product.stock < item.stock) {
            return res.status(400).json({ message: `❌ Stok produk ${item.product_id} tidak mencukupi` });
          }
          await ProductModel.decrementProductStock(item.product_id, item.stock);
          rowsToInsert.push({
            seller_id,
            flash_sale_id,
            product_id: item.product_id,
            variant_id: null,
            flash_stock: item.stock,
            discount_percentage: item.discount_percentage,
          });
        }
      }
    }

    if (rowsToInsert.length > 0) {
      await DiscountModel.createFlashSaleProducts(rowsToInsert);
    }
    for (const row of rowsToUpdate) {
      await DiscountModel.updateFlashSaleProductById(row.id, {
        flash_stock: row.flash_stock,
        discount_percentage: row.discount_percentage,
      });
    }

    return res.json({
      message: '✅ Flash sale berhasil diperbarui',
      inserted: rowsToInsert.length,
      updated: rowsToUpdate.length,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

async function deleteFlashSaleProducts(req, res) {
  try {
    const { id } = req.params;
    const seller_id = req.seller_id;
    const { product_id, variant_id } = req.query;

    const rawItems = await DiscountModel.findFlashSaleProductsByFilter({ flashSaleId: id });
    if (!rawItems.length) {
      return res.status(404).json({ message: '⚠️ Tidak ada item dengan flash_sale_id itu' });
    }

    let items = rawItems.filter((i) => i.seller_id === seller_id);
    if (product_id) items = items.filter((i) => i.product_id === product_id);
    if (variant_id) items = items.filter((i) => i.variant_id === variant_id);

    if (!items.length) {
      return res.status(404).json({ message: '⚠️ Tidak ada item cocok untuk dihapus' });
    }

    for (const i of items) {
      if (i.variant_id) {
        await ProductModel.incrementVariantStock(i.variant_id, i.flash_stock || 0);
      } else {
        await ProductModel.incrementProductStock(i.product_id, i.flash_stock || 0);
      }
    }

    await DiscountModel.deleteFlashSaleProductsByIds(items.map((i) => i.id));
    return res.json({ message: '✅ Item flash sale dihapus dan stok dikembalikan' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

// ===== EVENT =====

async function registerEventProducts(req, res) {
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller' });

  const seller_id = sellerInfo.id;
  const { event_id, products } = req.body;

  if (!event_id || !Array.isArray(products) || !products.length) {
    return res.status(400).json({ message: '❌ event_id & products wajib' });
  }

  try {
    const event = await DiscountModel.findEventById(event_id);
    if (!event) return res.status(404).json({ message: '❌ Event tidak ditemukan' });

    const eventCategories = normalizeEventCategories(event.categories);
    const rows = [];
    const rejected = [];

    for (const p of products) {
      if (!p.product_id || (!p.event_stock && p.event_stock !== 0) || !p.discount_percentage) {
        rejected.push({ ...p, reason: '❌ Data produk tidak lengkap' });
        continue;
      }
      if (p.event_stock <= 0) {
        rejected.push({ ...p, reason: '❌ Stok tidak boleh 0 atau habis' });
        continue;
      }

      const exists = await DiscountModel.findEventProductEntry({
        eventId: event_id,
        productId: p.product_id,
        variantId: p.variant_id || null,
      });
      if (exists) {
        rejected.push({ ...p, reason: '❌ Produk sudah terdaftar di event ini' });
        continue;
      }

      if (p.variant_id) {
        const variant = await ProductModel.findVariantById(p.variant_id);
        if (!variant) {
          rejected.push({ ...p, reason: '❌ Variant tidak ditemukan' });
          continue;
        }
        const parentProduct = await ProductModel.findById(variant.product_id);
        if (parentProduct?.seller_id !== seller_id) {
          rejected.push({ ...p, reason: '❌ Variant bukan milik seller ini' });
          continue;
        }

        const kategoriOK = !eventCategories.length || eventCategories.includes(parentProduct?.category_id);
        const stokOK = event.min_stock == null || p.event_stock >= event.min_stock;
        const diskonOK = event.min_discount == null || p.discount_percentage >= event.min_discount;

        if (!kategoriOK) rejected.push({ ...p, reason: '❌ Kategori produk tidak sesuai event' });
        else if (!stokOK) rejected.push({ ...p, reason: `❌ Stok kurang, minimal ${event.min_stock}` });
        else if (!diskonOK) rejected.push({ ...p, reason: `❌ Diskon kurang, minimal ${event.min_discount}%` });
        else {
          await ProductModel.updateVariantById(p.variant_id, {
            variant_stock: (variant.variant_stock || 0) - p.event_stock,
          });
          rows.push({
            seller_id,
            event_id,
            product_id: p.product_id,
            variant_id: p.variant_id,
            event_discount: p.discount_percentage,
            event_stock: p.event_stock,
          });
        }
      } else {
        const product = await ProductModel.findById(p.product_id);
        if (!product) {
          rejected.push({ ...p, reason: '❌ Produk tidak ditemukan' });
          continue;
        }
        if (product.seller_id !== seller_id) {
          rejected.push({ ...p, reason: '❌ Produk bukan milik seller ini' });
          continue;
        }

        const kategoriOK = !eventCategories.length || eventCategories.includes(product.category_id);
        const stokOK = event.min_stock == null || p.event_stock >= event.min_stock;
        const diskonOK = event.min_discount == null || p.discount_percentage >= event.min_discount;

        if (!kategoriOK) rejected.push({ ...p, reason: '❌ Kategori produk tidak sesuai event' });
        else if (!stokOK) rejected.push({ ...p, reason: `❌ Stok kurang, minimal ${event.min_stock}` });
        else if (!diskonOK) rejected.push({ ...p, reason: `❌ Diskon kurang, minimal ${event.min_discount}%` });
        else {
          await ProductModel.updateById(p.product_id, {
            stock: (product.stock || 0) - p.event_stock,
          });
          rows.push({
            seller_id,
            event_id,
            product_id: p.product_id,
            variant_id: null,
            event_discount: p.discount_percentage,
            event_stock: p.event_stock,
          });
        }
      }
    }

    if (!rows.length) {
      return res.status(400).json({ message: '❌ Tidak ada produk yang memenuhi aturan event', rejected });
    }

    await DiscountModel.createEventProducts(rows);
    return res.json({ message: '✅ Produk berhasil didaftarkan ke event', accepted: rows, rejected });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal daftar produk ke event', error: err.message });
  }
}

async function getSellerEvents(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller' });
    }
    const seller_id = sellerInfo.id;

    const events = await DiscountModel.findAllEvents();
    const now = DateTime.utc();

    const toUtc = (val) =>
      val instanceof Date ? DateTime.fromJSDate(val).toUTC() : DateTime.fromISO(String(val)).toUTC();

    const eventsWithSellerCount = await Promise.all(
      events.map(async (event) => {
        const myEventProducts = await DiscountModel.findEventProductsByEventId(event.id);
        const productIds = [...new Set<any>(myEventProducts.map((ep) => ep.product_id).filter(Boolean))];

        let myProducts = [];
        let sellerCount = 0;

        if (productIds.length > 0) {
          const [products, variants] = await Promise.all([
            ProductModel.findByIds(productIds, ['id', 'seller_id', 'product_name']),
            ProductModel.findVariantsByProductIds(productIds),
          ]);

          const variantsByProduct = new Map<any, any>();
          for (const v of variants) {
            if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
            variantsByProduct.get(v.product_id).push(v);
          }

          sellerCount = new Set<any>(products.map((p) => p.seller_id).filter(Boolean)).size;

          const ownProducts = products.filter((p) => p.seller_id === seller_id);
          myProducts = ownProducts.map((p) => {
            const eps = myEventProducts.filter((e) => e.product_id === p.id);
            const prodVariants = variantsByProduct.get(p.id) || [];
            let eventVariants = [];
            if (eps.some((e) => e.variant_id)) {
              eventVariants = prodVariants
                .filter((v) => eps.some((e) => e.variant_id === v.id))
                .map((v) => ({ variant_id: v.id, variant_name: v.variant_name }));
            }

            return {
              product_id: p.id,
              product_name: p.product_name,
              variants: eventVariants,
            };
          });
        }

        const start = toUtc(event.start_time);
        const end = toUtc(event.end_time);
        let status = 'upcoming';
        if (now >= start && now <= end) status = 'active';
        if (now > end) status = 'ended';

        return {
          ...event,
          my_products: myProducts,
          seller_count: sellerCount,
          status,
        };
      })
    );

    return res.json({
      message: '✅ Daftar event untuk seller dengan produk & varian',
      data: eventsWithSellerCount,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil event seller', error: err.message });
  }
}

async function updateEventProducts(req, res) {
  try {
    const { eventId } = req.params;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: '❌ items harus berupa array dan tidak boleh kosong' });
    }

    const results = [];

    for (const item of items) {
      const { product_id, variant_id, stock, event_discount } = item;

      const existing = await DiscountModel.findEventProductEntry({
        eventId,
        productId: product_id,
        variantId: variant_id || null,
      });

      if (!existing) {
        results.push({
          product_id,
          variant_id,
          success: false,
          message: '❌ Produk/varian tidak ditemukan di event',
        });
        continue;
      }

      if (typeof stock === 'number' && stock <= 0) {
        results.push({
          product_id,
          variant_id,
          success: false,
          message: '❌ Stok tidak boleh 0 atau habis',
        });
        continue;
      }

      let newStock = existing.event_stock;
      let newDiscount = existing.event_discount;

      if (typeof stock === 'number') {
        const diff = stock - existing.event_stock;
        newStock = stock;

        if (diff !== 0) {
          const targetVariantId = variant_id || existing.variant_id;
          if (targetVariantId) {
            const variant = await ProductModel.findVariantById(targetVariantId);
            if (!variant) {
              results.push({ product_id, variant_id, success: false, message: '❌ Gagal ambil data varian' });
              continue;
            }
            if (variant.product_id !== product_id) {
              results.push({ product_id, variant_id, success: false, message: '❌ Varian tidak sesuai dengan produk' });
              continue;
            }
            const updatedVariantStock = (variant.variant_stock || 0) - diff;
            if (updatedVariantStock < 0) {
              results.push({ product_id, variant_id, success: false, message: '❌ Stok varian tidak mencukupi' });
              continue;
            }
            await ProductModel.updateVariantById(targetVariantId, { variant_stock: updatedVariantStock });
          } else {
            const product = await ProductModel.findById(product_id);
            if (!product) {
              results.push({ product_id, success: false, message: '❌ Gagal ambil data produk' });
              continue;
            }
            const updatedProductStock = (product.stock || 0) - diff;
            if (updatedProductStock < 0) {
              results.push({ product_id, success: false, message: '❌ Stok produk tidak mencukupi' });
              continue;
            }
            await ProductModel.updateById(product_id, { stock: updatedProductStock });
          }
        }
      }

      if (typeof event_discount === 'number') newDiscount = event_discount;

      await DiscountModel.updateEventProduct({
        eventId,
        productId: product_id,
        variantId: variant_id || null,
        values: { event_stock: newStock, event_discount: newDiscount },
      });

      results.push({
        product_id,
        variant_id,
        success: true,
        message: '✅ Data event berhasil diperbarui',
        old_stock: existing.event_stock,
        new_stock: newStock,
        old_discount: existing.event_discount,
        new_discount: newDiscount,
      });
    }

    return res.json({ results });
  } catch (err) {
    console.error('💥 Fatal error:', err);
    return res.status(500).json({ message: '❌ Gagal batch update', error: err.message });
  }
}

async function getAvailableEventProducts(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller' });
    }
    const seller_id = sellerInfo.id;
    const { eventId } = req.params;

    const event = await DiscountModel.findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: '❌ Event tidak ditemukan' });
    }

    const eventCategoryIds = normalizeEventCategories(event.categories);
    const [eventProducts, products] = await Promise.all([
      DiscountModel.findEventProductsByEventId(eventId),
      ProductModel.findBySellerId(seller_id),
    ]);

    if (!products.length) {
      return res.json({ message: '✅ Tidak ada produk tersedia', count: 0, data: [] });
    }

    const filteredProducts =
      eventCategoryIds.length > 0
        ? products.filter((p) => p.category_id && eventCategoryIds.includes(p.category_id))
        : products;

    if (!filteredProducts.length) {
      return res.json({ message: '✅ Tidak ada produk tersedia untuk kategori event', count: 0, data: [] });
    }

    const enriched = await attachVariantsStockDiscountWithRealDiscount(filteredProducts);
    const available = enriched
      .map((p) => {
        const usedVariants = eventProducts.filter((ep) => ep.product_id === p.id).map((ep) => ep.variant_id);
        if (p.variants.length === 0) {
          return usedVariants.includes(null) ? null : p;
        }
        const freeVariants = p.variants.filter((v) => !usedVariants.includes(v.id));
        if (freeVariants.length === 0) return null;
        return { ...p, variants: freeVariants };
      })
      .filter(Boolean);

    return res.json({
      message: '✅ Produk yang tersedia untuk ditambahkan ke event',
      count: available.length,
      data: available,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil produk tersedia', error: err.message });
  }
}

async function restoreEventProductsStockIfSql(rows = []) {
  if (getProviderName() === 'supabase' || !rows.length) return;
  for (const row of rows) {
    const qty = Number(row.event_stock || 0);
    if (qty <= 0) continue;
    if (row.variant_id) {
      await ProductModel.incrementVariantStock(row.variant_id, qty);
    } else if (row.product_id) {
      await ProductModel.incrementProductStock(row.product_id, qty);
    }
  }
}

async function deleteEventProduct(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) {
      return res.status(401).json({ message: '❌ Harus login sebagai seller' });
    }
    const seller_id = sellerInfo.id;
    const { eventId, productId } = req.params;
    const { mode, variantId } = req.query;

    if (productId === 'all') {
      if (mode && mode !== 'products') {
        return res.status(400).json({
          message: "❌ Untuk productId 'all', mode harus 'products' atau tidak ditentukan",
        });
      }

      const sellerProducts = await ProductModel.findBySellerId(seller_id);
      const sellerProductIds = sellerProducts.map((p) => p.id);
      const allEp = await DiscountModel.findEventProductsByEventId(eventId);
      const toRestore = allEp.filter((ep) => sellerProductIds.includes(ep.product_id));
      await restoreEventProductsStockIfSql(toRestore);

      if (sellerProductIds.length > 0) {
        await DiscountModel.deleteEventProducts({ eventId, productIds: sellerProductIds });
      }

      return res.json({
        message: '✅ Semua produk seller dihapus dari event',
      });
    }

    const product = await ProductModel.findByIdAndSeller(productId, seller_id);
    if (!product) {
      return res.status(403).json({ message: '❌ Produk ini tidak dimiliki oleh seller' });
    }

    if (mode) {
      if (!['product', 'variant'].includes(mode)) {
        return res.status(400).json({
          message: "❌ Mode tidak valid. Gunakan 'product' atau 'variant' untuk produk tertentu",
        });
      }

      if (mode === 'product') {
        const allEp = await DiscountModel.findEventProductsByEventId(eventId);
        await restoreEventProductsStockIfSql(allEp.filter((ep) => ep.product_id === productId));
        await DiscountModel.deleteEventProducts({ eventId, productId });
        return res.json({ message: '✅ Produk dan semua variannya dihapus dari event' });
      }

      if (mode === 'variant') {
        if (!variantId) {
          return res.status(400).json({ message: "❌ Parameter 'variantId' diperlukan untuk mode 'variant'" });
        }
        const variants = await ProductModel.findVariantsByProductIds([productId]);
        const validVariant = variants.find((v) => v.id === variantId);
        if (!validVariant) {
          return res.status(404).json({ message: '❌ Varian tidak ditemukan atau bukan milik produk ini' });
        }

        const entry = await DiscountModel.findEventProductEntry({ eventId, productId, variantId });
        if (entry) await restoreEventProductsStockIfSql([entry]);
        await DiscountModel.deleteEventProducts({ eventId, productId, variantId });
        return res.json({ message: '✅ Varian produk dihapus dari event' });
      }
    }

    const allEp = await DiscountModel.findEventProductsByEventId(eventId);
    await restoreEventProductsStockIfSql(allEp.filter((ep) => ep.product_id === productId));
    await DiscountModel.deleteEventProducts({ eventId, productId });

    return res.json({ message: '✅ Produk dihapus dari event' });
  } catch (err) {
    return res.status(500).json({
      message: '❌ Gagal hapus produk atau varian dari event',
      error: err.message,
    });
  }
}

async function getEventDetailForSeller(req, res) {
  try {
    const { eventId } = req.params;
    const sellerInfo = parseSellerCookie(req);
    const sellerId = sellerInfo?.seller_id || sellerInfo?.id || null;

    const event = await DiscountModel.findEventById(eventId);
    if (!event) {
      return res.status(404).json({ message: '❌ Event tidak ditemukan' });
    }

    const eventProducts = await DiscountModel.findEventProductsByEventId(eventId);
    let products = [];

    if (eventProducts.length > 0) {
      const productIds = [...new Set<any>(eventProducts.map((ep) => ep.product_id))];
      const allProd = await ProductModel.findByIds(productIds, [
        'id',
        'product_name',
        'product_price',
        'product_image_url',
        'stock',
        'seller_id',
      ]);
      const prodData = sellerId ? allProd.filter((p) => p.seller_id === sellerId) : allProd;
      const enriched = await attachVariantsStockDiscountWithRealDiscount(prodData);

      products = enriched
        .map((p) => {
          const eventItems = eventProducts.filter((ep) => ep.product_id === p.id);
          if (p.variants.length === 0) {
            const ep = eventItems.find((e) => e.variant_id === null);
            if (!ep) return null;
            return {
              ...p,
              stock_asli: p.stock,
              event_stock: ep.event_stock,
              event_discount: ep.event_discount,
            };
          }

          const selectedVariants = p.variants.filter((v) =>
            eventItems.some((ep) => ep.variant_id === v.id)
          );
          if (selectedVariants.length === 0) return null;
          return {
            ...p,
            variants: selectedVariants.map((v) => {
              const ep = eventItems.find((e) => e.variant_id === v.id);
              return {
                ...v,
                event_stock: ep?.event_stock ?? null,
                event_discount: ep?.event_discount ?? null,
              };
            }),
          };
        })
        .filter(Boolean);
    }

    return res.json({
      message: '✅ Detail event flash sale',
      event: {
        ...event,
        rules: event.rules || null,
        products,
      },
    });
  } catch (err) {
    console.error('❌ Gagal ambil detail event:', err);
    return res.status(500).json({ message: '❌ Gagal ambil detail event', error: err.message });
  }
}

module.exports = {
  requireSeller,
  createStoreDiscount,
  getAvailableStoreDiscountProducts,
  getAllStoreDiscounts,
  getStoreDiscountById,
  duplicateStoreDiscount,
  editStoreDiscount,
  deleteStoreDiscount,
  registerFlashSale,
  getFlashSaleDateList,
  getSellerFlashSalesList,
  getFlashSaleDetail,
  getFlashSaleAvailableProducts,
  updateFlashSaleProducts,
  deleteFlashSaleProducts,
  registerEventProducts,
  getSellerEvents,
  updateEventProducts,
  getAvailableEventProducts,
  deleteEventProduct,
  getEventDetailForSeller,
};
