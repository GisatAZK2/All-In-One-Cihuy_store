const CartModel = require('../models/CartModel');
const ProductModel = require('../models/ProductModel');
const { attachVariantsStockDiscountWithRealDiscount, applyDiscount } = require('../utils/applyDiscountAndVariants');
const { parseUserCookie } = require('../utils/sessionHelper');

async function getCart(req, res) {
  const user = parseUserCookie(req);
  if (!user?.id) return res.status(403).json({ message: '❌ Harus login (cookie tidak valid)' });

  try {
    const cart = await CartModel.findByUserId(user.id);
    if (!cart || !cart.items?.length) return res.json({ message: '✅ Cart kosong', cart: [] });

    const productIds = [...new Set<any>(cart.items.map((c) => c.productId).filter(Boolean))];
    const variantIds = [...new Set<any>(cart.items.map((c) => c.variantId).filter(Boolean))];
    const [products, variants] = await Promise.all([
      ProductModel.findByIds(productIds),
      ProductModel.findVariantsByIds(variantIds),
    ]);

    const productsWithDiscount = await attachVariantsStockDiscountWithRealDiscount(products);
    const productMap = new Map<any, any>(productsWithDiscount.map((p) => [p.id, p]));
    const variantMap = new Map<any, any>(variants.map((v) => [v.id, v]));

    const detailedCart = cart.items
      .map((item) => {
        const product = productMap.get(item.productId);
        if (!product) return null;
        const variant = item.variantId ? variantMap.get(item.variantId) || null : null;
        const matchedVariant = variant ? product.variants?.find((pv) => pv.id === variant.id) : null;
        const discountPercentage = matchedVariant
          ? matchedVariant.applied_discount || 0
          : product.discountPercentage || 0;
        const basePrice = variant ? Number(variant.variant_price) : Number(product.product_price);
        const finalPrice = discountPercentage > 0 ? applyDiscount(basePrice, discountPercentage) : basePrice;

        return {
          productId: product.id,
          name: product.product_name,
          variantId: variant?.id || null,
          variantName: variant?.variant_name || null,
          qty: item.qty,
          basePrice,
          finalPrice,
          discountApplied: discountPercentage > 0 ? discountPercentage : null,
          isDiscounted: discountPercentage > 0,
        };
      })
      .filter(Boolean);

    return res.json({ message: '✅ Cart ditemukan', cart: detailedCart });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function addToCart(req, res) {
  const user = parseUserCookie(req);
  if (!user?.id) return res.status(403).json({ message: '❌ Harus login (cookie tidak valid)' });

  let { productId, variantId = null, qty = 1 } = req.body;
  if (!productId) return res.status(400).json({ message: '❌ productId wajib diisi' });

  try {
    const uuidPattern =
      /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})-([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
    if (uuidPattern.test(productId)) {
      const match = productId.match(uuidPattern);
      productId = match[1];
      variantId = match[2];
    }

    const cart = await CartModel.findByUserId(user.id);
    const currentItems = cart?.items || [];
    const idx = currentItems.findIndex(
      (item) => item.productId === productId && (item.variantId == variantId || (item.variantId == null && variantId == null))
    );

    const newItems = [...currentItems];
    if (idx !== -1) {
      newItems[idx] = { ...newItems[idx], qty: Number(newItems[idx].qty) + Number(qty) };
    } else {
      newItems.push({ productId, variantId, qty: Number(qty) });
    }

    await CartModel.saveItems(user.id, newItems, Boolean(cart));
    return res.json({ message: '✅ Produk ditambahkan ke cart', items: newItems });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function updateCart(req, res) {
  const user = parseUserCookie(req);
  if (!user?.id) return res.status(403).json({ message: '❌ Harus login (cookie tidak valid)' });

  const { productId, variantId = null, qty } = req.body;
  if (!productId || qty == null) return res.status(400).json({ message: '❌ productId & qty wajib diisi' });

  try {
    const cart = await CartModel.findByUserId(user.id);
    if (!cart || !cart.items.length) return res.status(404).json({ message: '❌ Cart kosong' });

    const items = [...cart.items];
    const idx = items.findIndex(
      (item) => item.productId === productId && (item.variantId == variantId || (item.variantId == null && variantId == null))
    );
    if (idx === -1) return res.status(404).json({ message: '❌ Produk tidak ada di cart' });

    if (Number(qty) <= 0) items.splice(idx, 1);
    else items[idx] = { ...items[idx], qty: Number(qty) };

    await CartModel.saveItems(user.id, items, true);
    return res.json({ message: '✅ Cart berhasil diupdate', items });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

async function removeFromCart(req, res) {
  const user = parseUserCookie(req);
  if (!user?.id) return res.status(403).json({ message: '❌ Harus login (cookie tidak valid)' });

  const { productId } = req.params;
  const { variantId } = req.query;

  try {
    const cart = await CartModel.findByUserId(user.id);
    if (!cart || !cart.items.length) return res.status(404).json({ message: '❌ Cart kosong' });

    const productHasVariant = cart.items.some((item) => item.productId === productId && item.variantId !== null);
    const newItems = cart.items.filter((item) => {
      const sameProduct = item.productId === productId;
      const sameVariant =
        variantId === undefined || variantId === null || variantId === 'null'
          ? item.variantId === null
          : item.variantId == variantId;

      if (!productHasVariant) return item.productId !== productId;
      if (variantId) return !(sameProduct && sameVariant);
      return item.productId !== productId;
    });

    await CartModel.saveItems(user.id, newItems, true);
    return res.json({ message: '✅ Item berhasil dihapus', items: newItems });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: '❌ Error server', error: err.message });
  }
}

module.exports = { addToCart, getCart, removeFromCart, updateCart };
