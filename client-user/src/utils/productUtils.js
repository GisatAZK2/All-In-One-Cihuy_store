export const sanitizeName = (name) => {
  return name
    ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    : 'unnamed-product';
};

export const formatPrice = (price) => {
  return Number.isFinite(price) && price >= 0 ? price.toLocaleString('id-ID') : 'N/A';
};


// Utility to parse image URLs
export const parseImageUrls = (imageData) => {
  if (!imageData) return ['https://placehold.co/300x200?text=Product'];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return ['https://placehold.co/300x200?text=Product'];
};