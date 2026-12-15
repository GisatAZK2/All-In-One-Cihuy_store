const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const HEADERS = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};

const buildQueryString = (params) =>
  Object.entries(params)
    .filter(([_, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');

export async function getAllProducts({ limit = 50, offset = 0 } = {}) {
  try {
    const queryString = buildQueryString({ limit, offset });
    const response = await fetch(`${APP_URL}/product/allproduct?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil semua produk: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getProductById(id) {
  try {
    const response = await fetch(`${APP_URL}/product/${id}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk dengan ID ${id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getProductsByCategory(category_id) {
  try {
    const response = await fetch(`${APP_URL}/product/by-category/${category_id}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk untuk kategori ${category_id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getCategoryById(id) {
  try {
    const response = await fetch(`${APP_URL}/categories/${id}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil kategori dengan ID ${id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getAllCategories() {
  try {
    const response = await fetch(`${APP_URL}/categories/all`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil daftar kategori: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    throw new Error(error.message);
  }
}

export const getSellerByName = async (name) => {
  try {
    const response = await fetch(`/api/sellers?name=${encodeURIComponent(name)}`, {
      method: 'GET',
      headers: HEADERS,
    });
    if (!response.ok) throw new Error('Seller not found');
    return await response.json();
  } catch (error) {
    throw new Error(error.message);
  }
};

export async function getNearbyProducts({ lat, lng, limit = 20, offset = 0 } = {}) {
  try {
    const queryString = buildQueryString({ lat, lng, limit, offset });
    const response = await fetch(`${APP_URL}/product/nearby-by-location?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk terdekat: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export const getBestSellingProducts = async ({ limit = 20, offset = 0 } = {}) => {
  try {
    const queryString = buildQueryString({ limit, offset });
    const response = await fetch(`${APP_URL}/product/terlaris?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk terlaris: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
};

export const getCheapestProducts = async ({ limit = 20, offset = 0 } = {}) => {
  try {
    const queryString = buildQueryString({ limit, offset });
    const response = await fetch(`${APP_URL}/product/sorted`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk terhemat: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
};

export async function getProductSuggestions(id, { limit = 4, offset = 0 } = {}) {
  try {
    const queryString = buildQueryString({ limit, offset });
    const response = await fetch(`${APP_URL}/product/${id}/suggestions?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      if (response.status === 404) {
        return { products: [] };
      }
      throw new Error(`Gagal mengambil saran produk untuk ID ${id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.suggestions)) {
      throw new Error('Format data saran produk tidak valid');
    }
    return { products: data.suggestions };
  } catch (error) {
    throw new Error(error.message);
  }
};

export async function getProductRatings(productId) {
  try {
    const response = await fetch(`${APP_URL}/product/${productId}/ratings`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil rating produk untuk ID ${productId}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (!data || typeof data.average_rating !== 'number' || !Number.isInteger(data.total_reviews) || !Array.isArray(data.ratings)) {
      throw new Error('Format data rating produk tidak valid');
    }

    return {
      message: data.message,
      average_rating: data.average_rating,
      total_reviews: data.total_reviews,
      ratings: data.ratings.map((rating) => ({
        id: rating.id,
        rating: rating.rating || 0,
        review_text: rating.review_text || 'Tidak ada ulasan teks',
        user_name: rating.users?.username || 'Pengguna Anonim',
        user_id: rating.users?.id || null,
        avatar: rating.users?.avatar || null,
        created_at: rating.created_at || new Date().toISOString(),
        review_images: Array.isArray(rating.review_images)
          ? rating.review_images.map((url) => (url.startsWith('/images') ? `/proxy${url}` : url))
          : [],
        rating_replies: Array.isArray(rating.rating_replies)
          ? rating.rating_replies.map((reply) => ({
              id: reply.id,
              seller_id: reply.seller_id || null,
              reply_text: reply.reply_text || '',
              created_at: reply.created_at || new Date().toISOString(),
              sellers: {
                id: reply.sellers?.id || null,
                store_name: reply.sellers?.store_name || 'Unknown Store',
                store_image_url: reply.sellers?.store_image_url || 'https://via.placeholder.com/150?text=No+Image',
              },
            }))
          : [],
      })),
    };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getTrendingProducts({ limit = 20, offset = 0 } = {}) {
  try {
    const queryString = buildQueryString({ limit, offset });
    const response = await fetch(`${APP_URL}/product/trending?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil produk trending: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}
