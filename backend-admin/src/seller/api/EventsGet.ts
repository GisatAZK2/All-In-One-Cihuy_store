export const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '');
export const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');
import { translations } from '../translations/FlashSaleTranslate';

const defaultHeaders = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};
const getAuthHeaders = () => {
  const token = typeof localStorage !== 'undefined' ? (localStorage.getItem('seller_token') || localStorage.getItem('token')) : null;
  return token ? { ...defaultHeaders, Authorization: `Bearer ${token}` } : defaultHeaders;
};

const validateApiUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};


export async function getEventGlobalList() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const url = `${APP_URL}/seller/V1/promoteseller/events/seller`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include',
    });

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 500) {
        throw new Error('Gagal mengambil daftar event. Silakan coba lagi nanti.');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.data)) {
      throw new Error('Data event global tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat daftar event global. Silakan coba lagi nanti.');
  }
}

export async function deleteEventAllGlobal(eventId, productId = null) {
  try {
    if (!eventId) {
      throw new Error('ID event global tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const url = `${APP_URL}/seller/V1/promoteseller/event/${eventId}/product/${
      productId || 'all'
    }`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Produk bukan milik penjual');
      }
      if (response.status === 404) {
        throw new Error('Event global atau produk tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal menghapus produk dari event');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons penghapusan event global tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal menghapus event global');
  }
}

export async function getEventGlobalDetails(eventId) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!eventId) {
      throw new Error('ID event global tidak valid');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/event/${eventId}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error('Event global tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal mengambil detail event. Silakan coba lagi nanti.');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !data.event) {
      throw new Error('Data detail event global tidak valid');
    }
    return data.event;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat detail event global');
  }
}

export async function getAvailableEventGlobalProducts(eventId) {
  try {
    if (!eventId) {
      throw new Error('ID event global tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const response = await fetch(
      `${APP_URL}/seller/V1/promoteseller/event/${eventId}/available-products`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include',
      }
    );

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error('Event global tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal mengambil produk tersedia. Silakan coba lagi nanti.');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.data)) {
      throw new Error('Data produk tersedia tidak valid');
    }
    return data.data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat produk tersedia');
  }
}

export async function deleteEventGlobal(eventId: any, productId: any = null, _variantId?: any) {
  try {
    if (!eventId) {
      throw new Error('ID event global tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const url = `${APP_URL}/seller/V1/promoteseller/event/${eventId}/product/${
      productId || 'all'
    }`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Produk bukan milik penjual');
      }
      if (response.status === 404) {
        throw new Error('Event global atau produk tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal menghapus produk dari event');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons penghapusan event global tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal menghapus event global');
  }
}

export async function registerEventGlobal(eventId, eventData) {
  try {
    if (!eventId || !eventData || !Array.isArray(eventData.products)) {
      throw new Error('Data event global tidak lengkap');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }

    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/event/register`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(eventData),
    });

    let responseBody;
    try {
      responseBody = await response.json();
    } catch {
      responseBody = { message: 'Tidak dapat membaca respons server' };
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw Object.assign(new Error(responseBody.message || 'Data tidak lengkap atau tidak ada produk yang memenuhi aturan'), {
          response: responseBody,
        });
      }
      if (response.status === 404) {
        throw new Error('Event tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal mendaftarkan produk ke event');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${responseBody.message || 'Unknown error'}`);
    }

    if (!responseBody || !responseBody.message || !Array.isArray(responseBody.accepted)) {
      throw new Error('Respons pembuatan event global tidak valid');
    }
    return responseBody;
  } catch (error) {
    throw error;
  }
}

export async function updateEventGlobalProducts(eventId, eventData) {
  try {
    if (!eventId) {
      throw new Error('ID event global tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!validateApiUrl(APP_URL)) {
      throw new Error('URL API tidak valid. Pastikan VITE_APP_URL diatur dengan benar di file .env.');
    }
    if (!eventData || !eventData.items || !Array.isArray(eventData.items)) {
      throw new Error('Data event global tidak lengkap');
    }

    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/event/${eventId}/products`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(eventData),
    });

    if (!response.ok) {
      let errorText;
      try {
        errorText = await response.text();
      } catch {
        errorText = 'Tidak dapat membaca respons server';
      }

      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw new Error('Items tidak valid');
      }
      if (response.status === 404) {
        throw new Error('Event global tidak ditemukan');
      }
      if (response.status === 500) {
        throw new Error('Gagal memperbarui produk');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.results)) {
      throw new Error('Respons pembaruan event global tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memperbarui produk event global');
  }
}

export async function getStoreDiscounts() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/store-discount/all`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.data)) {
      throw new Error('Data diskon tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data diskon');
  }
}

export async function getDiscountDetails(discountId) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(
      `${APP_URL}/seller/V1/promoteseller/store-discount/${discountId}`,
      {
        headers: getAuthHeaders(),
        credentials: 'include',
      }
    );
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error('Diskon tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat detail diskon');
  }
}

export async function getAvailableProducts() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/store-discount/available-products`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error('Seller tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Data produk tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data produk');
  }
}

export async function deleteStoreDiscount(discountId, productId = null, variantId = null) {
  try {
    if (!discountId) {
      throw new Error('ID diskon tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const queryParams = new URLSearchParams();
    if (productId) queryParams.append('product_id', productId);
    if (variantId) queryParams.append('variant_id', variantId);
    
    const url = `${APP_URL}/seller/V1/promoteseller/store-discount/${discountId}${
      queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;
    
    const response = await fetch(url, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons penghapusan diskon tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal menghapus diskon');
  }
}

export async function createStoreDiscount(discountData) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!discountData || !discountData.name || !discountData.start_time || !discountData.end_time || !discountData.items) {
      throw new Error('Data diskon tidak lengkap');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/store-discount/create`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(discountData),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw new Error('Field wajib tidak lengkap');
      }
      if (response.status === 409) {
        throw new Error('Diskon dengan nama dan periode sama sudah ada atau produk/varian sudah ada di diskon aktif');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.store_discount) {
      throw new Error('Respons pembuatan diskon tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal membuat diskon');
  }
}

export async function editStoreDiscount(discountId, discountData) {
  try {
    if (!discountId) {
      throw new Error('ID diskon tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!discountData || !discountData.items || !Array.isArray(discountData.items)) {
      throw new Error('Data diskon tidak lengkap');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/store-discount/edit/${discountId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(discountData),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw new Error('Field wajib tidak lengkap');
      }
      if (response.status === 404) {
        throw new Error('Diskon tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons pembaruan diskon tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memperbarui diskon');
  }
}

export async function duplicateStoreDiscount(discountId, duplicateData) {
  try {
    if (!discountId) {
      throw new Error('ID diskon tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!duplicateData || !duplicateData.newStartTime || !duplicateData.newEndTime) {
      throw new Error('Data duplikasi diskon tidak lengkap');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/store-discount/duplicate/${discountId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(duplicateData),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error('Diskon lama tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.store_discount) {
      throw new Error('Respons duplikasi diskon tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal menduplikasi diskon');
  }
}

export async function registerFlashSale(flashSaleId, flashSaleData) {
  try {
    if (!flashSaleId || !flashSaleData || !Array.isArray(flashSaleData.items)) {
      throw new Error('Data flash sale tidak lengkap');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/register`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(flashSaleData),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw new Error('Field wajib tidak lengkap');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      if (response.status === 404) {
        throw new Error('Sesi flash sale tidak ditemukan');
      }
      if (response.status === 409) {
        throw new Error('Produk sudah terdaftar di flash sale yang sama');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.flash_sale_id) {
      throw new Error('Respons pembuatan flash sale tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal mendaftarkan flash sale');
  }
}

export async function getFlashSaleDateList() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/date-list`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.items) {
      throw new Error('Data daftar flash sale tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat daftar tanggal flash sale');
  }
}

export async function getFlashSaleList() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/list`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.data)) {
      throw new Error('Data flash sale tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat daftar flash sale');
  }
}

export async function getFlashSaleDetails(flashSaleId) {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/${flashSaleId}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      if (response.status === 404) {
        throw new Error('Flash sale tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    return data.data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat detail flash sale');
  }
}

export async function updateFlashSaleProducts(flashSaleId, flashSaleData) {
  try {
    if (!flashSaleId) {
      throw new Error('ID flash sale tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    if (!flashSaleData || !flashSaleData.items || !Array.isArray(flashSaleData.items)) {
      throw new Error('Data flash sale tidak lengkap');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/${flashSaleId}/products`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(flashSaleData),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 400) {
        throw new Error('Field wajib tidak lengkap');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      if (response.status === 404) {
        throw new Error('Flash sale tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons pembaruan flash sale tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memperbarui produk flash sale');
  }
}

export async function deleteFlashSale(flashSaleId, productId = null, variantId = null) {
  try {
    if (!flashSaleId) {
      throw new Error('ID flash sale tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const queryParams = new URLSearchParams();
    if (productId) queryParams.append('product_id', productId);
    if (variantId) queryParams.append('variant_id', variantId);

    const url = `${APP_URL}/seller/V1/promoteseller/flash-sale/${flashSaleId}${
      queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      }
      if (response.status === 403) {
        throw new Error('Akses ditolak. Pastikan API key valid atau login sebagai seller.');
      }
      if (response.status === 404) {
        throw new Error('Flash sale atau item tidak ditemukan');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.message) {
      throw new Error('Respons penghapusan flash sale tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal menghapus flash sale');
  }
}

export async function getAvailableFlashSaleProducts(flashSaleId: any, language: any = 'id') {
  try {
    if (!flashSaleId) {
      throw new Error(translations[language].invalidFlashSaleId || 'ID flash sale tidak valid');
    }
    if (!API_KEY) {
      throw new Error(translations[language].apiKeyNotFound || 'API key tidak ditemukan. Pastikan VITE_API_KEY_URL diatur di file .env.');
    }
    const response = await fetch(`${APP_URL}/seller/V1/promoteseller/flash-sale/${flashSaleId}/products/available`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error(translations[language].mustLoginAsSeller || 'Harus login sebagai seller');
      }
      if (response.status === 404) {
        throw new Error(translations[language].flashSaleNotFound || 'Flash sale tidak ditemukan');
      }
      throw new Error(`${translations[language].httpError || 'HTTP error! status'}: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.data) {
      throw new Error(translations[language].invalidResponse || 'Respons produk tersedia tidak valid');
    }
    const items = data.data.map((p) => ({
      product_id: p.id,
      product_data: {
        product_name: p.product_name,
        product_image_url: p.product_image_url,
        stock: p.stock,
        product_price: p.product_price,
      },
      variants: p.variants.map((v) => ({
        variant_id: v.id,
        variant_data: {
          variant_name: v.variant_name,
          variant_image_url: v.variant_image_url,
          variant_stock: v.variant_stock,
        },
        in_flash_sale: v.in_flash_sale,
      })),
      in_flash_sale: p.in_flash_sale,
      variant_mode: p.variant_mode,
    }));
    return { items };
  } catch (error) {
    throw new Error(error.message || translations[language].failLoadAvailableProducts || 'Gagal memuat produk tersedia');
  }
}