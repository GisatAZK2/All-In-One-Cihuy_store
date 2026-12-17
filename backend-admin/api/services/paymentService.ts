const axios = require('axios');
const crypto = require('crypto');

const MIDTRANS_CHANNELS = [
  { channel_code: 'other_qris', name: 'QRIS', category: 'qris', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/58ae1c43cfe5c57bb2032c85bf9aa58fdfabf9c8/Payment%20Channel/Miscellaneous/QRIS.svg', min_amount: 1, max_amount: 10000000 },
  { channel_code: 'gopay', name: 'GoPay', category: 'ewallet', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/Gopay.png', min_amount: 1, max_amount: 50000000 },
  { channel_code: 'shopeepay', name: 'ShopeePay', category: 'ewallet', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/refs/heads/main/Payment%20Channel/E-Wallet/Shopee%20Pay.png', min_amount: 1, max_amount: 20000000 },
  { channel_code: 'ovo', name: 'OVO', category: 'ewallet', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/E-Wallet/OVO.png', min_amount: 100, max_amount: 20000000 },
  { channel_code: 'bca_va', name: 'BCA Virtual Account', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BCA.png', min_amount: 10000, max_amount: 50000000 },
  { channel_code: 'bni_va', name: 'BNI Virtual Account', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BNI.png', min_amount: 1, max_amount: 50000000 },
  { channel_code: 'bri_va', name: 'BRI Virtual Account', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/BRI.png', min_amount: 1, max_amount: 50000000000 },
  { channel_code: 'permata_va', name: 'Permata Virtual Account', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/Permata.png', min_amount: 1, max_amount: 9999999999 },
  { channel_code: 'echannel', name: 'Mandiri Bill Payment', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/Mandiri.png', min_amount: 1, max_amount: 50000000000 },
  { channel_code: 'cimb_va', name: 'CIMB Virtual Account', category: 'bank_transfer', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Bank/Bank%20Logo/CIMB%20Niaga.png', min_amount: 1, max_amount: 50000000 },
  { channel_code: 'indomaret', name: 'Indomaret', category: 'retail', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Supermarket/Indomaret.png', min_amount: 10000, max_amount: 2500000 },
  { channel_code: 'alfamart', name: 'Alfamart', category: 'retail', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/main/Payment%20Channel/Supermarket/Alfamart.png', min_amount: 10000, max_amount: 5000000 },
  { channel_code: 'dana', name: 'DANA', category: 'ewallet', logo: 'https://raw.githubusercontent.com/Adekabang/indonesia-logo-library/refs/heads/main/Payment%20Channel/E-Wallet/DANA.png', min_amount: 100, max_amount: 20000000, custom_ui_supported: false },
  // Card payment requires a secure browser tokenization integration.
  { channel_code: 'credit_card', name: 'Kartu Kredit', category: 'card', logo: null, min_amount: 10000, max_amount: 50000000, custom_ui_supported: false },
];

function stableStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(stableStringify).join(',')}]`;
  return `{${Object.keys(obj).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(',')}}`;
}

function generateSignature(payload, secretKey) {
  return crypto.createHmac('sha256', secretKey).update(stableStringify(payload)).digest('hex');
}

function signCryptoPayload(payload) {
  const secret = process.env.CRYPTO_SECRET_KEY || 'please_set_a_real_secret_in_env';
  return generateSignature(payload, secret);
}

function mapMidtransToDBStatus(status) {
  const value = String(typeof status === 'object' ? status?.transaction_status : status || '').toLowerCase();
  if (value === 'settlement' || value === 'success' || value === 'completed') return 'success';
  if (value === 'capture') return String(status?.fraud_status || '').toLowerCase() === 'accept' ? 'success' : 'pending';
  if (['pending', 'authorize'].includes(value)) return 'pending';
  if (value === 'expire' || value === 'expired') return 'expired';
  if (value === 'deny' || value === 'failed') return 'failed';
  if (value === 'cancel' || value === 'cancelled' || value === 'canceled') return 'cancelled';
  if (value === 'refund' || value === 'partial_refund') return 'refunded';
  return 'pending';
}

function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  if (!serverKey) throw new Error('Midtrans Server Key is required');
  return {
    serverKey,
    isProduction,
    apiUrl: isProduction ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com',
  };
}

function getMidtransChannels() {
  return MIDTRANS_CHANNELS;
}

function getPaymentChannelMetadata() {
  return {
    CHANNEL_LOGOS: Object.fromEntries(MIDTRANS_CHANNELS.map(({ channel_code, logo }) => [channel_code, logo])),
    CHANNEL_LIMITS: Object.fromEntries(MIDTRANS_CHANNELS.map(({ channel_code, min_amount, max_amount }) => [channel_code, { min_amount, max_amount }])),
    BANK_CODES: { BCA: '014', MANDIRI: '008', BNI: '009', BRI: '002', CIMB: '022', PERMATA: '013' },
  };
}

function toMidtransExpiryIso(value) {
  if (!value) return null;
  const raw = String(value).trim();
  const explicitZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const normalized = explicitZone ? raw : raw.replace(' ', 'T') + '+07:00';
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function createCoreTransaction({ orderId, amount, items, customer, channel }) {
  const config = getMidtransConfig();
  const selectedChannel = MIDTRANS_CHANNELS.find((entry) => entry.channel_code === channel);
  if (!selectedChannel) throw new Error('Unsupported Midtrans payment channel');
  if (amount < selectedChannel.min_amount || amount > selectedChannel.max_amount) {
    throw new Error(`Nominal transaksi tidak memenuhi batas untuk ${selectedChannel.name}`);
  }
  const paymentDetails = {
    other_qris: { payment_type: 'qris', qris: { acquirer: 'gopay' } },
    gopay: { payment_type: 'gopay', gopay: { enable_callback: false } },
    shopeepay: { payment_type: 'shopeepay', shopeepay: {} },
    ovo: { payment_type: 'ovo', ovo: { payer_phone_number: customer.phone } },
    bca_va: { payment_type: 'bank_transfer', bank_transfer: { bank: 'bca' } },
    bni_va: { payment_type: 'bank_transfer', bank_transfer: { bank: 'bni' } },
    bri_va: { payment_type: 'bank_transfer', bank_transfer: { bank: 'bri' } },
    permata_va: { payment_type: 'bank_transfer', bank_transfer: { bank: 'permata' } },
    echannel: { payment_type: 'echannel', echannel: { bill_info1: 'Pembayaran', bill_info2: 'Pesanan Cihuy Store' } },
    cimb_va: { payment_type: 'bank_transfer', bank_transfer: { bank: 'cimb' } },
    indomaret: { payment_type: 'cstore', cstore: { store: 'indomaret', message: 'CIHUY STORE' } },
    alfamart: { payment_type: 'cstore', cstore: { store: 'alfamart', message: 'CIHUY STORE' } },
  }[channel];
  if (!paymentDetails) throw new Error('Metode pembayaran ini belum tersedia untuk checkout aplikasi. Pilih kanal lain.');
  if (channel === 'ovo' && !customer.phone) throw new Error('Nomor telepon diperlukan untuk pembayaran OVO. Lengkapi nomor telepon akun Anda.');

  const chargePayload: Record<string, any> = {
    ...paymentDetails,
    transaction_details: { order_id: orderId, gross_amount: Math.round(amount) },
    item_details: items,
    customer_details: customer,
  };
  const response = await axios.post(`${config.apiUrl}/v2/charge`, chargePayload, {
    auth: { username: config.serverKey, password: '' },
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    timeout: 15000,
  });
  const instructions = await normalizePaymentInstructions(response.data, channel, config);
  if (!instructions.payment_expiry) {
    try {
      const transaction = await getMidtransTransactionStatus(orderId);
      if (transaction.order_id === orderId
        && Math.round(Number(transaction.gross_amount)) === Math.round(Number(amount))) {
        instructions.payment_expiry = toMidtransExpiryIso(transaction.expiry_time || transaction.expiry_date);
      }
    } catch {
      // Keep the payment usable when Midtrans status is temporarily unavailable; never invent an expiry.
    }
  }
  return instructions;
}

async function normalizePaymentInstructions(result, channel, config = getMidtransConfig()) {
  const qrAction = result.actions?.find((action) => action.name === 'generate-qr-code-v2')
    || result.actions?.find((action) => action.name === 'generate-qr-code');
  let qrImage = null;
  const qrUrl = qrAction?.url || (result.payment_type === 'qris' && result.transaction_id
    ? `${config.apiUrl}/v2/qris/${encodeURIComponent(result.transaction_id)}/qr-code`
    : null);
  if (qrUrl) {
    const url = new URL(qrUrl);
    if (url.protocol === 'https:' && url.hostname === new URL(config.apiUrl).hostname) {
      try {
        const imageResponse = await axios.get(url.toString(), {
          auth: { username: config.serverKey, password: '' },
          responseType: 'arraybuffer',
          timeout: 10000,
        });
        qrImage = `data:image/png;base64,${Buffer.from(imageResponse.data).toString('base64')}`;
      } catch {
        // Preserve the transaction and QR payload if the optional image endpoint is unavailable.
      }
    }
  }

  const vaNumber = (result.va_numbers || []).find((entry) => entry.va_number);
  const candidateDeeplink = result.actions?.find((action) => action.name === 'deeplink-redirect')?.url;
  let deeplink = null;
  if (candidateDeeplink) {
    try {
      const parsed = new URL(candidateDeeplink);
      const providerScheme = ['gojek:', 'gopay:', 'shopeeid:', 'shopeepay:'].includes(parsed.protocol);
      const providerHosts = ['gojek.link', 'gopay.co.id', 'airpay.co.id', 'shopee.co.id'];
      const providerWebLink = parsed.protocol === 'https:'
        && providerHosts.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
      if (providerScheme || providerWebLink) deeplink = candidateDeeplink;
    } catch {
      deeplink = null;
    }
  }
  const paymentGuidance = {
    other_qris: ['Buka aplikasi bank atau e-wallet yang mendukung QRIS.', 'Pilih menu pindai QR, lalu konfirmasi pembayaran sesuai nominal.'],
    gopay: ['Selesaikan pembayaran di aplikasi GoPay atau pindai QRIS menggunakan aplikasi bank.'],
    shopeepay: ['Selesaikan pembayaran melalui ShopeePay. Jika tautan aplikasi tersedia, gunakan tombol Buka aplikasi pembayaran.'],
    ovo: ['Permintaan pembayaran dikirim ke aplikasi OVO pada nomor yang terdaftar.', 'Buka notifikasi OVO dan setujui pembayaran segera; transaksi OVO memiliki waktu konfirmasi singkat.'],
    bca_va: ['Buka BCA mobile, ATM, atau internet banking.', 'Pilih transfer Virtual Account dan masukkan nomor di atas.'],
    bni_va: ['Buka wondr by BNI, ATM, atau internet banking.', 'Pilih pembayaran Virtual Account dan masukkan nomor di atas.'],
    bri_va: ['Buka BRImo atau ATM BRI.', 'Pilih pembayaran BRIVA dan masukkan nomor di atas.'],
    permata_va: ['Buka aplikasi atau ATM bank pilihan.', 'Pilih transfer ke Virtual Account Permata dan masukkan nomor di atas.'],
    echannel: ['Buka Livin’ by Mandiri atau ATM Mandiri.', 'Pilih pembayaran Multipayment, masukkan kode perusahaan dan kode pembayaran di atas.'],
    cimb_va: ['Buka OCTO atau ATM CIMB Niaga.', 'Pilih pembayaran Virtual Account dan masukkan nomor di atas.'],
    indomaret: ['Tunjukkan kode pembayaran kepada kasir Indomaret sebelum batas waktu.'],
    alfamart: ['Tunjukkan kode pembayaran kepada kasir Alfamart sebelum batas waktu.'],
  }[channel] || [];
  return {
    transaction_id: result.transaction_id,
    transaction_status: result.transaction_status,
    payment_type: result.payment_type,
    payment_channel: channel,
    payment_expiry: toMidtransExpiryIso(result.expiry_time || result.expiry_date),
    bank: vaNumber?.bank || (channel === 'echannel' ? 'mandiri' : null),
    va_number: vaNumber?.va_number || result.permata_va_number || null,
    biller_code: result.biller_code || null,
    bill_key: result.bill_key || null,
    payment_code: result.payment_code || null,
    store: result.store || null,
    qr_image: qrImage,
    qr_string: result.qr_string || null,
    deeplink,
    guidance: paymentGuidance,
  };
}

async function getMidtransTransactionStatus(orderId) {
  const config = getMidtransConfig();
  const response = await axios.get(`${config.apiUrl}/v2/${encodeURIComponent(orderId)}/status`, {
    auth: { username: config.serverKey, password: '' },
    headers: { Accept: 'application/json' },
    timeout: 10000,
  });
  return response.data;
}

module.exports = {
  createCoreTransaction,
  generateSignature,
  getMidtransChannels,
  getMidtransConfig,
  getMidtransTransactionStatus,
  getPaymentChannelMetadata,
  normalizePaymentInstructions,
  toMidtransExpiryIso,
  mapMidtransToDBStatus,
  signCryptoPayload,
  stableStringify,
};
