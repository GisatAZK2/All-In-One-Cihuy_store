const fetch = require('node-fetch');

const BASE_URL = 'https://www.emsifa.com/api-wilayah-indonesia/api';

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch gagal: ${res.status}`);
  return res.json();
}

async function getProvinces() {
  return fetchJSON(`${BASE_URL}/provinces.json`);
}

async function getRegencies(provinsiId) {
  return fetchJSON(`${BASE_URL}/regencies/${provinsiId}.json`);
}

async function getDistricts(kabupatenId) {
  return fetchJSON(`${BASE_URL}/districts/${kabupatenId}.json`);
}

async function getVillages(kecamatanId) {
  return fetchJSON(`${BASE_URL}/villages/${kecamatanId}.json`);
}

async function getWilayahName(url, id) {
  const list = await fetchJSON(url);
  const found = list.find((item) => String(item.id) === String(id));
  return found ? found.name : null;
}

module.exports = {
  BASE_URL,
  fetchJSON,
  getDistricts,
  getProvinces,
  getRegencies,
  getVillages,
  getWilayahName,
};
