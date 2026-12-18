const getBuyerHeaders = () => {
  const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function requestWishlist(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...getBuyerHeaders(),
      ...options.headers,
    },
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Wishlist gagal dimuat. Silakan coba lagi.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function getWishlist() {
  const data = await requestWishlist('/growth/wishlist');
  return Array.isArray(data.items) ? data.items : [];
}

export function toggleWishlist(productId, variantId = null) {
  return requestWishlist('/growth/wishlist/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, variant_id: variantId }),
  });
}
