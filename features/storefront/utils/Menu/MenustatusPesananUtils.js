export const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const formatDate = (dateString) => {
  if (!dateString) return 'Tidak Diketahui';
  const date = new Date(dateString);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatPrice = (price) => {
  return Number.isFinite(price) && price >= 0 ? price.toLocaleString('id-ID') : '0';
};

export const getStatusText = (status, pickupMethod) => {
  const statusMap = {
    pending: 'Menunggu Pembayaran',
    'sedang di kemas': 'Sedang Dikemas',
    'sedang di antar': 'Sedang Diantar',
    'siap di ambil': 'Siap Diambil',
    diterima: pickupMethod === 'diambil' ? 'Sudah Diambil' : 'Sudah Diantar',
    'diterima oleh pembeli': 'Diterima Pembeli',
  };
  return statusMap[status] || status || 'Tidak Diketahui';
};

export const getProgressWidth = (status) => {
  const progressMap = {
    pending: '25%',
    'sedang di kemas': '50%',
    'sedang di antar': '75%',
    'siap di ambil': '75%',
    diterima: '100%',
    'diterima oleh pembeli': '100%',
  };
  return progressMap[status] || '0%';
};

export const slugify = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};