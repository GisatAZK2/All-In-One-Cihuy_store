export const formatCurrency = (amount) => {
  return `Rp${(amount || 0).toLocaleString('id-ID')}`;
};

export const formatDate = (date) => {
  return new Date(date).toLocaleString('id-ID');
};

export const formatSource = (source) => {
  switch (source) {
    case 'auto_cancel_refund':
      return 'Refund Pembatalan Otomatis';
    case 'order_payment_balance':
      return 'Pembayaran Pesanan';
    default:
      return source || 'Transaksi';
  }
};