const crypto = require('crypto');
const axios = require('axios');
const NodeCache = require('node-cache');

const XENDIT_BASE_URL = 'https://api.xendit.co';
const cache = new NodeCache();

function stableStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(stableStringify).join(',')}]`;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

function generateSignature(payload, secretKey) {
  return crypto.createHmac('sha256', secretKey).update(stableStringify(payload)).digest('hex');
}

function signCryptoPayload(payload) {
  const secret = process.env.CRYPTO_SECRET_KEY || 'please_set_a_real_secret_in_env';
  return generateSignature(payload, secret);
}

function mapXenditToDBStatus(xStatus) {
  if (!xStatus) return 'pending';
  const s = xStatus.toString().toLowerCase();
  const mapping = {
    pending: 'pending',
    processing: 'processing',
    in_progress: 'processing',
    completed: 'success',
    success: 'success',
    failed: 'failed',
    reject: 'rejected',
    rejected: 'rejected',
    expired: 'expired',
    cancel: 'cancelled',
    cancelled: 'cancelled',
    canceled: 'cancelled',
  };
  return mapping[s] || s;
}

async function withRetry(fn, retries = 5, delay = 500) {
  let attempt = 0;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (err) {
      if (err.response?.status === 429) {
        const waitTime = delay * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, waitTime));
        attempt += 1;
      } else {
        throw err;
      }
    }
  }
  throw new Error('Max retries exceeded (Xendit API).');
}

async function getXenditMode() {
  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) return 'unknown';
  if (key.startsWith('xnd_development')) return 'sandbox';
  if (key.startsWith('xnd_production')) return 'production';
  return 'unknown';
}

async function getXenditChannels() {
  const cacheKey = 'xendit_channels';
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) return [];

  try {
    const mode = await getXenditMode();
    const res = await withRetry(() =>
      axios.get(`${XENDIT_BASE_URL}/payment_channels`, {
        auth: { username: key, password: '' },
      })
    );
    if (!Array.isArray(res.data)) return [];
    let channels = res.data;
    if (mode === 'sandbox') {
      channels = channels.filter((ch) => ch.channel_category !== 'RETAIL_OUTLET');
    }
    cache.set(cacheKey, channels, 3600);
    return channels;
  } catch (err) {
    console.error('Gagal ambil payment channels:', err.response?.data || err.message);
    return [];
  }
}

async function getXenditInvoice(invoiceId) {
  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) return null;
  try {
    const res = await withRetry(() =>
      axios.get(`${XENDIT_BASE_URL}/v2/invoices/${invoiceId}`, {
        auth: { username: key, password: '' },
      })
    );
    if (!res.data || !res.data.id) return null;
    return res.data;
  } catch (err) {
    console.error('Gagal ambil invoice details:', err.response?.data || err.message);
    return null;
  }
}

function getPaymentChannelMetadata() {
  const CHANNEL_LOGOS = {
    AKULAKU: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Financing/Akulaku.png',
    ALFAMART: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Supermarket/Alfamart.png',
    ASTRAPAY: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/refs/heads/main/Bill%20Payment/E-Wallet/Astra%20Pay.png',
    BCA: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BCA.png',
    BJB: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BJB.png',
    BNC: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BNC.png',
    BNI: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BNI.png',
    BRI_DIRECT_DEBIT: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BRI.png',
    BRI: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BRI.png',
    BSI: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BSI.png',
    CIMB: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/CIMB%20Niaga.png',
    DANA: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/refs/heads/main/Payment%20Channel/E-Wallet/DANA.png',
    GOPAY: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/Gopay.png',
    GOPAY_RECURRING: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/Gopay.png',
    INDODANA: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Financing/Indodana.png',
    INDOMARET: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Supermarket/Indomaret.png',
    KREDIVO: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Financing/Kredivo.png',
    LINKAJA: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/LinkAja.png',
    MANDIRI: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/Mandiri.png',
    OVO: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/OVO.png',
    PERMATA: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/Permata.png',
    QRIS: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/58ae1c43cfe5c57bb2032c85bf9aa58fdfabf9c8/Payment%20Channel/Miscellaneous/QRIS.svg',
    SHOPEEPAY: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/refs/heads/main/Payment%20Channel/E-Wallet/Shopee%20Pay.png',
  };

  const CHANNEL_LIMITS = {
    AKULAKU: { min_amount: 1000, max_amount: 25000000 },
    ALFAMART: { min_amount: 10000, max_amount: 5000000 },
    ASTRAPAY: { min_amount: 100, max_amount: 20000000 },
    BCA: { min_amount: 10000, max_amount: 50000000 },
    BJB: { min_amount: 1, max_amount: 2000000000 },
    BNC: { min_amount: 1, max_amount: 50000000000 },
    BNI: { min_amount: 1, max_amount: 50000000 },
    BRI_DIRECT_DEBIT: { min_amount: 1, max_amount: 50000000 },
    BRI: { min_amount: 1, max_amount: 50000000000 },
    BSI: { min_amount: 1, max_amount: 50000000000 },
    CIMB: { min_amount: 1, max_amount: 50000000 },
    DANA: { min_amount: 100, max_amount: 20000000 },
    GOPAY: { min_amount: 1, max_amount: 50000000 },
    GOPAY_RECURRING: { min_amount: 1, max_amount: 50000000 },
    INDODANA: { min_amount: 10000, max_amount: 25000000 },
    INDOMARET: { min_amount: 10000, max_amount: 2500000 },
    KREDIVO: { min_amount: 1000, max_amount: 30000000 },
    LINKAJA: { min_amount: 100, max_amount: 10000000 },
    MANDIRI: { min_amount: 1, max_amount: 50000000000 },
    OVO: { min_amount: 100, max_amount: 20000000 },
    PERMATA: { min_amount: 1, max_amount: 9999999999 },
    QRIS: { min_amount: 1, max_amount: 10000000 },
    SHOPEEPAY: { min_amount: 1, max_amount: 20000000 },
  };

  const BANK_CODES = {
    BCA: '014',
    MANDIRI: '008',
    BNI: '009',
    BRI: '002',
    CIMB: '022',
    PERMATA: '013',
    BJB: '110',
    BNC: '490',
    BSI: '451',
  };

  return { CHANNEL_LOGOS, CHANNEL_LIMITS, BANK_CODES };
}

module.exports = {
  Listpaymentchanel: getPaymentChannelMetadata,
  generateSignature,
  getPaymentChannelMetadata,
  getXenditChannels,
  getXenditInvoice,
  getXenditMode,
  mapXenditToDBStatus,
  signCryptoPayload,
  stableStringify,
};
