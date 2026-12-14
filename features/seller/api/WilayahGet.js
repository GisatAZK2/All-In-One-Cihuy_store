const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '');
const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');

const defaultHeaders = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};

export async function getProvinces() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/wilayah/provinsi`, {
      headers: defaultHeaders,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data)) {
      throw new Error('Data provinsi tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data provinsi');
  }
}

export async function getRegencies(provinsiId) {
  try {
    if (!provinsiId) {
      throw new Error('ID provinsi tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/wilayah/kabupaten/${provinsiId}`, {
      headers: defaultHeaders,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data)) {
      throw new Error('Data kabupaten tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data kabupaten');
  }
}

export async function getDistricts(kabupatenId) {
  try {
    if (!kabupatenId) {
      throw new Error('ID kabupaten tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/wilayah/kecamatan/${kabupatenId}`, {
      headers: defaultHeaders,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data)) {
      throw new Error('Data kecamatan tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data kecamatan');
  }
}

export async function getVillages(kecamatanId) {
  try {
    if (!kecamatanId) {
      throw new Error('ID kecamatan tidak valid');
    }
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await fetch(`${APP_URL}/wilayah/kelurahan/${kecamatanId}`, {
      headers: defaultHeaders,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data)) {
      throw new Error('Data kelurahan tidak valid');
    }
    return data;
  } catch (error) {
    throw new Error(error.message || 'Gagal memuat data kelurahan');
  }
}