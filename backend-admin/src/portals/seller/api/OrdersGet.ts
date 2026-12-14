const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '');
const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');

const defaultHeaders = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};
const getAuthHeaders = () => {
  const token = typeof localStorage !== 'undefined' ? (localStorage.getItem('seller_token') || localStorage.getItem('token')) : null;
  return token ? { ...defaultHeaders, Authorization: `Bearer ${token}` } : defaultHeaders;
};

export async function getSellerOrders() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/seller/V1/order/seller/all`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.orders)) {
      throw new Error('Data orders tidak valid');
    }
    return data.orders;
  } catch (error) {
    throw error;
  }
}

export async function updateOrderStatus(orderId, action, barcodeId = null) {
  try {
    if (!orderId) {
      throw new Error('ID order tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const body: Record<string, any> = { action };
    if (barcodeId) {
      body.barcodeId = barcodeId;
    }
    const response = await fetch(`${APP_URL}/seller/V1/order/orders/${orderId}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 400) {
        throw new Error('Aksi tidak valid atau status tidak sesuai alur');
      } else if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      } else if (response.status === 404) {
        throw new Error('Order tidak ditemukan');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.order) {
      throw new Error('Data order tidak valid');
    }
    return data.order;
  } catch (error) {
    throw error;
  }
}

export async function validateOrderBarcode(barcodeId) {
  try {
    if (!barcodeId) {
      throw new Error('Barcode ID tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/seller/V1/orders/verify-barcode`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ barcodeId }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 400) {
        throw new Error('Barcode tidak valid');
      } else if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      } else if (response.status === 404) {
        throw new Error('Barcode tidak ditemukan');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !data.order_id) {
      throw new Error('Data barcode tidak valid');
    }
    return data;
  }catch (error) {
    throw error;
  }
}

export async function generateAWB(orderIds) {
  try {
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new Error('Order IDs tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/seller/V1/awbseller/seller/generate-awb`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ orderIds }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      } else if (response.status === 400) {
        throw new Error('Order IDs tidak valid');
      } else if (response.status === 404) {
        throw new Error('Pesanan tidak ditemukan atau bukan milik seller');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const blob = await response.blob();
    return blob;
  } catch (error) {
    throw error;
  }
}

export async function getCancelledOrders() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/seller/V1/order/seller/cancelled`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai seller');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.orders)) {
      throw new Error('Data orders tidak valid');
    }
    return data.orders;
  } catch (error) {
    throw error;
  }
}

export async function getCompletedOrders() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/seller/V1/order/seller/completed`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error('Harus login sebagai penjual');
      } else if (response.status === 500) {
        throw new Error('Kesalahan server');
      }
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.orders)) {
      throw new Error('Data orders tidak valid');
    }
    return data.orders;
  } catch (error) {
    throw error;
  }
}