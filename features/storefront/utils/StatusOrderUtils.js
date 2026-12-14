
export const formatDate = (dateString) => {
  if (!dateString) return 'Tanggal tidak tersedia';
  const date = new Date(dateString);
  return isNaN(date.getTime())
    ? 'Tanggal tidak valid'
    : date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

export const formatPrice = (price) => {
  if (price == null) return '0';
  return price.toLocaleString('id-ID');
};

export const getStatusText = (status, pickupMethod) => {
  if (!status) return 'Tidak Diketahui';
  const isPickup = pickupMethod === 'diambil';
  const statusMap = {
    pending: 'Menunggu Konfirmasi',
    'sedang di kemas': 'Sedang Dikemas',
    'sedang di antar': isPickup ? 'Siap Diambil' : 'Sedang Diantar',
    'siap di ambil': isPickup ? 'Siap Diambil' : 'Tidak Diketahui',
    diterima: 'Diterima',
    'diterima oleh pembeli': 'Diterima oleh Pembeli',
    dibatalkan: 'Dibatalkan',
  };
  return statusMap[status.toLowerCase()] || 'Tidak Diketahui';
};

export const getProgressWidth = (status) => {
  const progressMap = {
    pending: '0%',
    'sedang di kemas': '33%',
    'sedang di antar': '66%',
    'siap di ambil': '66%',
    diterima: '100%',
    'diterima oleh pembeli': '100%',
    dibatalkan: '0%',
  };
  return progressMap[status.toLowerCase()] || '0%';
};

export const slugify = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};