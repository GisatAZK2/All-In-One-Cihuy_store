
import React from 'react';
import PropTypes from 'prop-types';
import { formatPrice } from '../../../utils/StatusOrderUtils';

const normalizeImageUrl = (item) => {
  const imageUrl = item.image_url || item.product_image_url;
  if (!imageUrl) {
    return 'https://placehold.co/400x400?text=No+Image';
  }
  if (Array.isArray(imageUrl)) {
    return imageUrl[0] || 'https://placehold.co/400x400?text=No+Image';
  }
  if (typeof imageUrl === 'string') {
    // Split comma-separated string and take the first valid URL
    const urls = imageUrl.split(',').map(url => url.trim()).filter(url => url);
    return urls[0] || 'https://placehold.co/400x400?text=No+Image';
  }
  return 'https://placehold.co/400x400?text=No+Image';
};

const OrderItem = ({ item, index, itemPrice }) => {
  const price = item.price_per_item || itemPrice || 0;
  const discountedPrice = item.discount_percentage ? price * (1 - item.discount_percentage / 100) : price;
  const productName = item.product_name || 'Produk Tidak Diketahui';
  // Normalize image URL
  const productImage = normalizeImageUrl(item);
  const quantity = item.quantity || 1;
  const variantName = item.variant?.variant_name || null;

  if (!item || !item.orderItemId) {
    console.warn('Invalid order item:', item);
    return null; 
  }

  return (
    <div className="flex items-start gap-4 p-3 bg-white rounded-lg shadow-sm">
      <img
        src={productImage}
        alt={productName}
        className="w-20 h-20 rounded-md object-contain"
        onError={(e) => (e.target.src = 'https://placehold.co/400x400?text=No+Image')}
        loading="lazy"
      />
      <div className="flex-1">
        <h3 className="text-base font-poppins font-semibold text-gray-900">
          {productName}
          {variantName ? ` (${variantName})` : ''}
        </h3>
        <p className="text-sm font-inter text-gray-600">
          Rp {formatPrice(discountedPrice)} x {quantity}
        </p>
        {item.discount_percentage > 0 && (
          <p className="text-sm font-inter text-red-500">
            Diskon: {item.discount_percentage}%
          </p>
        )}
        {item.hasRated && (
          <p className="text-sm font-inter text-green-600">Sudah dirating</p>
        )}
      </div>
      <p className="text-base font-robotoSlab font-bold text-yellow-600">
        Rp {formatPrice(discountedPrice * quantity)}
      </p>
    </div>
  );
};

OrderItem.propTypes = {
  item: PropTypes.shape({
    orderItemId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    product_name: PropTypes.string,
    image_url: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string), PropTypes.any]),
    product_image_url: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string), PropTypes.any]),
    price_per_item: PropTypes.number,
    discount_percentage: PropTypes.number,
    quantity: PropTypes.number,
    variant: PropTypes.shape({
      variant_name: PropTypes.string,
    }),
    hasRated: PropTypes.bool,
  }).isRequired,
  index: PropTypes.number.isRequired,
  itemPrice: PropTypes.number,
};

export default OrderItem;