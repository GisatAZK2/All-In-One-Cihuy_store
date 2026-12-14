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

export async function getProductById(id) {
  try {
    if (!id) {
      throw new Error('ID produk tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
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
    throw { error: error.message };
  }
}

export async function getSearchMeta() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/search/meta`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil meta data: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw { error: error.message };
  }
}

export async function getSearchSuggestions({ query, limit = 10 } = {}) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const queryString = buildQueryString({ q: query, limit });
    const response = await fetch(`${APP_URL}/search/suggest?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil saran pencarian: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw { error: error.message };
  }
}

export async function searchProducts({ query, limit = 20, offset = 0 } = {}) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const queryString = buildQueryString({ q: query, limit, offset });
    const response = await fetch(`${APP_URL}/search?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal melakukan pencarian: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      products: data.products || [],
      sellers: data.sellers || [],
      pagination: data.pagination || { limit, offset },
      message: data.message,
    };
  } catch (error) {
    throw { error: error.message };
  }
}

export async function searchSellers({ query, limit = 20, offset = 0 } = {}) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const queryString = buildQueryString({ q: query, limit, offset });
    const response = await fetch(`${APP_URL}/search/seller?${queryString}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal melakukan pencarian toko: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      sellers: data.sellers || [],
      pagination: data.pagination || { limit, offset },
      message: data.message,
    };
  } catch (error) {
    throw { error: error.message };
  }
}