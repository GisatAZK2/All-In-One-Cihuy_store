const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err.response?.status === 429 || err.message.includes('timeout')) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (attempt === maxRetries - 1) {
          throw new Error(`Max retries reached: ${err.message}`);
        }
      } else {
        throw err;
      }
    }
  }
};

const withTimeout = (promise, ms = 150000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timed out after 15 minutes.')), ms)
    ),
  ]);
};

const formatProduct = (data, productId) => {
  if (!data || !data.product) {
    throw new Error(`Produk dengan ID ${productId} tidak ditemukan`);
  }
  const product = {
    id: data.product.id,
    name: data.product.product_name,
    price: data.product.product_price,
    discount: data.product.discount || 0,
    images: (() => {
      let images = data.product.product_image_url;
      if (typeof images === 'string') {
        try {
          images = JSON.parse(images);
        } catch {
          images = [images];
        }
      }
      return Array.isArray(images)
        ? images.filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url))
        : [images].filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url));
    })(),
    variants: (data.product.variants || []).map((variant) => ({
      id: variant.id,
      name: variant.variant_name,
      price: variant.variant_price,
      stock: variant.variant_stock || 0,
      image: variant.variant_image_url
        ? variant.variant_image_url.startsWith('/images')
          ? `/proxy${variant.variant_image_url}`
          : variant.variant_image_url
        : null,
    })),
    stock: data.product.stock || 0,
    seller_id: data.product.seller?.id || null,
    store_name: data.product.seller?.store_name || 'Unknown Seller',
    is_delivery_available: data.product.is_delivery_available !== false,
  };
  return product;
};

export { retryWithBackoff, withTimeout, formatProduct };