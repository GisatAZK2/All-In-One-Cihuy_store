const { v4: uuidv4 } = require('uuid');
const NodeCache = require('node-cache');
const ProductModel = require('../../models/ProductModel');
const SellerModel = require('../../models/SellerModel');
const CategoryModel = require('../../models/CategoryModel');
const { uploadFile, removeFiles } = require('../../services/storageService');
const { fromDbArray } = require('../../database/sqlUtils');
const generateKeywords = require('../../utils/keywordGenerator');
const { convertToWebp } = require('../../utils/imageHelper');
const { attachVariantsStockDiscountWithRealDiscount } = require('../../utils/applyDiscountAndVariants');
const { parseSellerCookie } = require('../../utils/sessionHelper');

const cache = new NodeCache({ stdTTL: 10 });

function invalidateSellerProductCache(productId, sellerId) {
  if (productId && sellerId) {
    cache.del(`product_${productId}_seller_${sellerId}`);
  }
}

async function uploadProductImageBuffer({ sellerId, folder, buffer }) {
  const filePath = `${sellerId}/${folder}/${uuidv4()}.webp`;
  const webpBuffer = await convertToWebp(buffer);
  return uploadFile({
    bucket: 'product-images',
    filePath,
    buffer: webpBuffer,
    contentType: 'image/webp',
    upsert: true,
  });
}

function normalizeImageList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  const parsed = fromDbArray(raw);
  if (parsed.length > 0) return parsed.filter(Boolean);
  return typeof raw === 'string' ? [raw] : [];
}

async function uploadProduct(req, res) {
  const {
    seller_id,
    productName,
    productDescription,
    category_id,
    stock,
    variants,
    productPrice,
  } = req.body;

  if (!seller_id || !productName || !productDescription || !category_id) {
    return res.status(400).json({ message: '❌ Semua field wajib diisi' });
  }

  if (!req.files?.productImages?.length) {
    return res.status(400).json({ message: '❌ Minimal 1 gambar produk diperlukan' });
  }

  try {
    const seller = await SellerModel.findById(seller_id);
    if (!seller) {
      return res.status(404).json({ message: '❌ Seller tidak ditemukan' });
    }

    const productImagesUrls = [];
    for (const img of req.files.productImages) {
      const publicUrl = await uploadProductImageBuffer({
        sellerId: seller_id,
        folder: 'products',
        buffer: img.buffer,
      });
      productImagesUrls.push(publicUrl);
    }

    const imageField = productImagesUrls.length === 1 ? productImagesUrls[0] : productImagesUrls;
    const keywords = [...generateKeywords(productName), ...generateKeywords(productDescription)];

    let parsedVariants = [];
    try {
      if (variants) parsedVariants = JSON.parse(variants);
    } catch {
      return res.status(400).json({ message: '❌ Format varian tidak valid' });
    }

    const uploadedVariants = [];
    let totalStock = stock ? parseInt(stock, 10) : 0;
    let finalProductPrice = 0;
    let minPrice = 0;
    let maxPrice = 0;

    if (Array.isArray(parsedVariants) && parsedVariants.length > 0) {
      for (let i = 0; i < parsedVariants.length; i += 1) {
        const v = parsedVariants[i];
        let variantImageUrl = v.image_url || null;

        if (req.files?.variantImages?.[i]) {
          variantImageUrl = await uploadProductImageBuffer({
            sellerId: seller_id,
            folder: 'variants',
            buffer: req.files.variantImages[i].buffer,
          });
        }

        uploadedVariants.push({
          product_id: null,
          variant_name: v.name,
          variant_price: parseFloat(v.price),
          variant_stock: parseInt(v.stock, 10),
          variant_image_url: variantImageUrl,
        });
      }

      const prices = uploadedVariants.map((v) => v.variant_price);
      minPrice = Math.min(...prices);
      maxPrice = Math.max(...prices);
      finalProductPrice = minPrice;
      totalStock = uploadedVariants.reduce((sum, v) => sum + v.variant_stock, 0);
    } else {
      const parsedPrice = parseFloat(productPrice);
      if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({
          message: '❌ Produk tanpa varian harus memiliki harga lebih dari 0',
        });
      }
      finalProductPrice = parsedPrice;
      minPrice = parsedPrice;
      maxPrice = parsedPrice;
    }

    const product = await ProductModel.create({
      seller_id,
      category_id,
      seller_name: seller.name,
      seller_email: seller.email,
      product_name: productName,
      product_description: productDescription,
      product_price: finalProductPrice,
      min_price: minPrice,
      max_price: maxPrice,
      stock: totalStock,
      product_image_url: imageField,
      keywords,
    });

    if (uploadedVariants.length > 0) {
      const variantRows = uploadedVariants.map((v) => ({ ...v, product_id: product.id }));
      const insertedVariants = await ProductModel.createVariants(variantRows);
      return res.status(201).json({
        message: '✅ Produk berhasil diunggah',
        data: { ...product, variants: insertedVariants.length ? insertedVariants : variantRows },
      });
    }

    return res.status(201).json({
      message: '✅ Produk berhasil diunggah',
      data: { ...product, variants: uploadedVariants },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '❌ Terjadi error', error: error.message });
  }
}

async function getAllProducts(req, res) {
  if (!req.cookies?.seller_info) {
    return res.status(401).json({ message: '❌ Harus login sebagai seller' });
  }
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(400).json({ message: '❌ Cookie seller tidak valid' });
  }

  try {
    const products = await ProductModel.findBySellerId(sellerInfo.id);
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(products);

    return res.status(200).json({
      message: `✅ ${products.length} produk dari seller ${sellerInfo.store_name}`,
      products: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({
      message: '❌ Gagal mengambil semua produk',
      error: error.message,
    });
  }
}

async function getProductsByCategory(req, res) {
  if (!req.cookies?.seller_info) {
    return res.status(401).json({ message: '❌ Harus login sebagai seller' });
  }
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(400).json({ message: '❌ Cookie seller tidak valid' });
  }

  const { category_id } = req.params;

  try {
    const category = await CategoryModel.findById(category_id);
    if (!category) {
      return res.status(404).json({ message: '❌ Kategori tidak ditemukan' });
    }

    const products = await ProductModel.findAllWithDetails({
      categoryId: category_id,
      sellerId: sellerInfo.id,
      includeOrderItems: false,
    });
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount(products);

    return res.status(200).json({
      message: `✅ Ditemukan ${products.length} produk dalam kategori "${category.name}" milik seller ${sellerInfo.store_name}`,
      category: category.name,
      products: productsWithVariants,
    });
  } catch (error) {
    return res.status(500).json({
      message: '❌ Server error',
      error: error.message,
    });
  }
}

async function getProductById(req, res) {
  const { id } = req.params;

  if (!req.cookies?.seller_info) {
    return res.status(401).json({ message: '❌ Harus login sebagai seller' });
  }
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(400).json({ message: '❌ Cookie seller tidak valid' });
  }

  const cacheKey = `product_${id}_seller_${sellerInfo.id}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return res.status(200).json({
      message: '✅ Produk ditemukan (cache)',
      product: cached,
    });
  }

  try {
    const product = await ProductModel.findByIdAndSeller(id, sellerInfo.id);
    if (!product) {
      return res.status(404).json({ message: '❌ Produk tidak ditemukan untuk seller ini' });
    }

    const seller = await SellerModel.findById(product.seller_id);
    const productsWithVariants = await attachVariantsStockDiscountWithRealDiscount([product]);

    const result = {
      ...productsWithVariants[0],
      seller: seller
        ? {
            id: seller.id,
            name: seller.name,
            email: seller.email,
            phone: seller.phone,
            store_name: seller.store_name,
            store_address: seller.store_address,
            store_image_url: seller.store_image_url,
          }
        : null,
    };

    cache.set(cacheKey, result);

    return res.status(200).json({
      message: '✅ Produk ditemukan',
      product: result,
    });
  } catch (err) {
    return res.status(500).json({
      message: '❌ Gagal mengambil produk',
      error: err.message,
    });
  }
}

async function updateProduct(req, res) {
  const productId = req.params.id;
  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  const {
    productName,
    productDescription,
    category_id,
    stock,
    productPrice,
    variants,
    productImagesToDelete,
  } = req.body;

  try {
    const oldProduct = await ProductModel.findByIdAndSeller(productId, sellerInfo.id);
    if (!oldProduct) {
      return res.status(404).json({ message: '❌ Produk tidak ditemukan / bukan milikmu' });
    }

    let toDelete = [];
    if (productImagesToDelete) {
      try {
        toDelete = productImagesToDelete.startsWith('[')
          ? JSON.parse(productImagesToDelete)
          : [productImagesToDelete];
      } catch {
        return res.status(400).json({
          message: '❌ Format productImagesToDelete tidak valid (harus JSON array atau string)',
        });
      }
    }

    if (toDelete.length > 0) {
      await removeFiles({ bucket: 'product-images', paths: toDelete });
    }

    const productImagesUrls = [];
    if (req.files?.productImages?.length) {
      for (const img of req.files.productImages) {
        const publicUrl = await uploadProductImageBuffer({
          sellerId: oldProduct.seller_id,
          folder: 'products',
          buffer: img.buffer,
        });
        productImagesUrls.push(publicUrl);
      }
    }

    const oldImages = normalizeImageList(oldProduct.product_image_url);
    const remainingOldImages = oldImages.filter((url) => !toDelete.includes(url));
    const finalProductImages = [...remainingOldImages, ...productImagesUrls];

    let imageField = null;
    if (finalProductImages.length === 1) imageField = finalProductImages[0];
    else if (finalProductImages.length > 1) imageField = finalProductImages;

    const keywords = [
      ...generateKeywords(productName || oldProduct.product_name),
      ...generateKeywords(productDescription || oldProduct.product_description),
    ];

    let parsedVariants = [];
    if (variants) {
      try {
        parsedVariants = JSON.parse(variants);
      } catch {
        return res.status(400).json({ message: '❌ Format varian tidak valid (harus JSON array)' });
      }
    }

    const oldVariants = await ProductModel.findVariantsByProductIds([productId]);
    const uploadedVariants = [];

    if (Array.isArray(parsedVariants) && parsedVariants.length > 0) {
      for (let i = 0; i < parsedVariants.length; i += 1) {
        const v = parsedVariants[i];
        let variantImageUrl = v.image_url || null;

        if (req.files?.variantImages?.[i]) {
          variantImageUrl = await uploadProductImageBuffer({
            sellerId: oldProduct.seller_id,
            folder: 'variants',
            buffer: req.files.variantImages[i].buffer,
          });
        }

        if (v.id) {
          await ProductModel.updateVariantById(v.id, {
            variant_name: v.name,
            variant_price: parseFloat(v.price),
            variant_stock: parseInt(v.stock, 10),
            variant_image_url: variantImageUrl || v.image_url,
          });
          uploadedVariants.push({
            ...v,
            variant_image_url: variantImageUrl || v.image_url,
          });
        } else {
          const inserted = await ProductModel.createVariants([
            {
              product_id: productId,
              variant_name: v.name,
              variant_price: parseFloat(v.price),
              variant_stock: parseInt(v.stock, 10),
              variant_image_url: variantImageUrl,
            },
          ]);
          if (inserted?.[0]) {
            uploadedVariants.push({
              ...v,
              id: inserted[0].id,
              variant_image_url: inserted[0].variant_image_url,
            });
          }
        }
      }
    }

    const updatedMap = new Map<any, any>(uploadedVariants.filter((v) => v.id).map((v) => [v.id, v]));
    const allVariants = oldVariants
      .map((o) => updatedMap.get(o.id) || o)
      .concat(uploadedVariants.filter((v) => !v.id || !oldVariants.some((o) => o.id === v.id)));

    const prices = allVariants.map((v) => parseFloat(v.price ?? v.variant_price));
    const stocks = allVariants.map((v) => parseInt(v.stock ?? v.variant_stock, 10));

    let totalStock = 0;
    let finalProductPrice = 0;
    let minPrice = 0;
    let maxPrice = 0;

    if (prices.length > 0) {
      minPrice = Math.min(...prices);
      maxPrice = Math.max(...prices);
      finalProductPrice = minPrice;
      totalStock = stocks.reduce((sum, s) => sum + s, 0);
    } else {
      finalProductPrice = productPrice ? parseFloat(productPrice) : oldProduct.product_price;
      totalStock = stock ? parseInt(stock, 10) : oldProduct.stock;
      minPrice = finalProductPrice;
      maxPrice = finalProductPrice;
    }

    const updated = await ProductModel.updateById(productId, {
      product_name: productName || oldProduct.product_name,
      product_description: productDescription || oldProduct.product_description,
      category_id: category_id || oldProduct.category_id,
      product_price: finalProductPrice,
      min_price: minPrice,
      max_price: maxPrice,
      stock: totalStock,
      product_image_url: imageField,
      keywords,
    });

    invalidateSellerProductCache(productId, sellerInfo.id);

    return res.json({
      message: '✅ Produk berhasil diperbarui',
      data: {
        ...updated,
        variants: allVariants,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: '❌ Terjadi kesalahan saat edit produk',
      error: error.message,
    });
  }
}

async function deleteProduct(req, res) {
  const { id } = req.params;
  const { type = 'product', mode = 'all' } = req.query;

  const sellerInfo = parseSellerCookie(req);
  if (!sellerInfo?.id) {
    return res.status(401).json({ error: '❌ Harus login sebagai seller' });
  }

  try {
    if (type === 'variant') {
      const variant = await ProductModel.findVariantById(id);
      if (!variant) {
        return res.status(404).json({ message: '❌ Varian tidak ditemukan / bukan milikmu' });
      }

      const parentProduct = await ProductModel.findByIdAndSeller(variant.product_id, sellerInfo.id);
      if (!parentProduct) {
        return res.status(404).json({ message: '❌ Varian tidak ditemukan / bukan milikmu' });
      }

      if (variant.variant_image_url) {
        await removeFiles({ bucket: 'product-images', paths: [variant.variant_image_url] });
      }

      await ProductModel.deleteVariantById(id);

      const remainingVariants = await ProductModel.findVariantsByProductIds([variant.product_id]);
      const totalStock = remainingVariants.reduce((sum, v) => sum + Number(v.variant_stock || 0), 0);
      await ProductModel.updateById(variant.product_id, { stock: totalStock });

      invalidateSellerProductCache(variant.product_id, sellerInfo.id);

      return res.status(200).json({ message: '✅ Varian berhasil dihapus & stok diperbarui' });
    }

    const product = await ProductModel.findByIdAndSeller(id, sellerInfo.id);
    if (!product) {
      return res.status(404).json({ message: '❌ Produk tidak ditemukan / bukan milikmu' });
    }

    const variants = await ProductModel.findVariantsByProductIds([id]);

    if (mode === 'variant_only') {
      if (variants.length > 0) {
        const variantUrls = variants.map((v) => v.variant_image_url).filter(Boolean);
        if (variantUrls.length > 0) {
          await removeFiles({ bucket: 'product-images', paths: variantUrls });
        }
        await ProductModel.deleteVariantsByProductId(id);
      }

      invalidateSellerProductCache(id, sellerInfo.id);
      return res.status(200).json({ message: '✅ Semua varian berhasil dihapus' });
    }

    const productUrls = normalizeImageList(product.product_image_url);
    const variantUrls = variants.map((v) => v.variant_image_url).filter(Boolean);

    if (productUrls.length > 0) {
      await removeFiles({ bucket: 'product-images', paths: productUrls });
    }
    if (variantUrls.length > 0) {
      await removeFiles({ bucket: 'product-images', paths: variantUrls });
    }

    await ProductModel.deleteVariantsByProductId(id);
    await ProductModel.deleteById(id);
    invalidateSellerProductCache(id, sellerInfo.id);

    return res.status(200).json({ message: '✅ Produk dan semua varian berhasil dihapus' });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal menghapus', error: error.message });
  }
}

module.exports = {
  uploadProduct,
  getAllProducts,
  getProductsByCategory,
  getProductById,
  updateProduct,
  deleteProduct,
};
