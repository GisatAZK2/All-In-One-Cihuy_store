import React from 'react';

// Utility function to normalize image URLs
const normalizeImageUrl = (url) => {
  if (!url) {
    console.warn('normalizeImageUrl: Invalid or empty URL', { url });
    return '/placeholder-image.jpg';
  }

  try {
    // Handle array input
    if (Array.isArray(url)) {
      if (url.length === 0) {
        console.warn('normalizeImageUrl: Empty array provided', { url });
        return '/placeholder-image.jpg';
      }
      const firstUrl = url[0];
      if (typeof firstUrl === 'string' && (firstUrl.startsWith('http://') || firstUrl.startsWith('https://'))) {
        return firstUrl;
      }
      console.warn('normalizeImageUrl: First URL in array is invalid', { firstUrl, url });
      return '/placeholder-image.jpg';
    }

    // Handle string input
    if (typeof url !== 'string') {
      console.warn('normalizeImageUrl: Input is not a string or array', { url });
      return '/placeholder-image.jpg';
    }

    let cleanedUrl = url.replace(/^"|"$/g, '').trim();

    // Handle JSON-encoded strings
    try {
      const parsed = JSON.parse(cleanedUrl);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cleanedUrl = parsed[0].startsWith('http://') || parsed[0].startsWith('https://')
          ? parsed[0]
          : '/placeholder-image.jpg';
      } else if (typeof parsed === 'string' && (parsed.startsWith('http://') || parsed.startsWith('https://'))) {
        cleanedUrl = parsed;
      } else {
        console.warn('normalizeImageUrl: Parsed JSON is not a valid URL or array', { parsed });
        return '/placeholder-image.jpg';
      }
    } catch {
      // Not a JSON string, proceed with cleanedUrl
    }

    // Validate URL
    if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://')) {
      return cleanedUrl;
    }

    console.warn('normalizeImageUrl: Invalid or non-HTTP URL', { cleanedUrl });
    return '/placeholder-image.jpg';
  } catch (error) {
    console.error('normalizeImageUrl: Error normalizing URL', { url, error });
    return '/placeholder-image.jpg';
  }
};

const RatingItem = ({ item, ratingItem, handleRatingChange, handleImageUpload }) => {
  const productName = item?.product_name || 'Produk Tidak Diketahui';
  const rawProductImage = item?.product_image_url;
  const productImage = normalizeImageUrl(rawProductImage) || '/placeholder-image.jpg';
  const variantName = item?.variant?.variant_name || null;

  // Log image details for debugging
  React.useEffect(() => {
    if (item?.orderItemId) {
      console.log('RatingItem image details:', {
        orderItemId: item.orderItemId,
        productName,
        rawProductImage,
        rawProductImageType: Array.isArray(rawProductImage) ? 'array' : typeof rawProductImage,
        cleanedProductImage: productImage,
      });
    }
  }, [item?.orderItemId, productName, rawProductImage, productImage]);

  // Validate item data
  if (!item || !item.orderItemId) {
    console.warn('Invalid rating item:', item);
    return null; // Skip rendering invalid items
  }

  if (item.hasRated) {
    return (
      <div className="p-3 bg-gray-50 rounded-lg opacity-50">
        <div className="flex gap-3 mb-2">
          <img
            src={productImage}
            alt={productName}
            className="w-16 h-16 rounded-md object-contain"
            onError={(e) => {
              console.error('RatingItem image load error:', {
                productName,
                rawProductImage,
                cleanedProductImage: productImage,
              });
              e.target.src = '/placeholder-image.png';
            }}
            loading="lazy"
          />
          <h4 className="text-sm font-poppins font-semibold text-gray-900">
            {productName}
            {variantName ? ` (${variantName})` : ''}
          </h4>
        </div>
        <p className="text-sm font-inter text-green-600">Sudah dirating</p>
      </div>
    );
  }

  return (
    <div className="p-3 bg-gray-50 rounded-lg">
      <div className="flex gap-3 mb-2">
        <img
          src={productImage}
          alt={productName}
          className="w-16 h-16 rounded-md object-contain"
          onError={(e) => {
            console.error('RatingItem image load error:', {
              productName,
              rawProductImage,
              cleanedProductImage: productImage,
            });
            e.target.src = '/placeholder-image.png';
          }}
          loading="lazy"
        />
        <h4 className="text-sm font-poppins font-semibold text-gray-900">
          {productName}
          {variantName ? ` (${variantName})` : ''}
        </h4>
      </div>
      <div className="mb-3">
        <h5 className="text-sm font-poppins text-gray-700">Rating:</h5>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => handleRatingChange(item.orderItemId, 'rating', star)}
              className={`text-2xl ${ratingItem.rating >= star ? 'text-yellow-400' : 'text-gray-300'} transition-colors`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3">
        <h5 className="text-sm font-poppins text-gray-700">Ulasan:</h5>
        <textarea
          value={ratingItem.reviewText || ''}
          onChange={(e) => handleRatingChange(item.orderItemId, 'reviewText', e.target.value)}
          className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-yellow-300 focus:border-yellow-300 transition-all"
          placeholder="Tulis ulasan..."
          rows={3}
        />
      </div>
      <div>
        <h5 className="text-sm font-poppins text-gray-700">Gambar (Opsional):</h5>
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => handleImageUpload(item.orderItemId, e.target.files)}
          className="mt-1 p-1 border rounded-lg w-full text-sm"
        />
        {ratingItem.images?.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {ratingItem.images.map((image, idx) => (
              <img
                key={idx}
                src={URL.createObjectURL(image)}
                alt={`Preview ${idx}`}
                className="w-16 h-16 object-contain rounded"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RatingItem;