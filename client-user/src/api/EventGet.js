const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const HEADERS = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};

export async function getEventList() {
  try {
    const response = await fetch(`${APP_URL}/discount/event/list`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil daftar event: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getFlashSaleCustomerList() {
  try {
    const response = await fetch(`${APP_URL}/discount/flash-sale-customer/list`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil daftar flash sale pelanggan: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getFlashSale(id) {
  try {
    const response = await fetch(`${APP_URL}/discount/flash-sale-customer/${id}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil flash sale dengan ID ${id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getEvent(id) {
  try {
    const response = await fetch(`${APP_URL}/discount/event/${id}`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil detail event dengan ID ${id}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}


export async function getBankList() {
  try {
    const response = await fetch(`${APP_URL}/seller/V1/payment/listbank`, {
      method: 'GET',
      headers: HEADERS,
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil daftar bank: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.banks; 
  } catch (error) {
    throw new Error(error.message);
  }
}