export const generateRandomCode = () => {
  return Math.random().toString(36).substring(2, 11);
};

export const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err.status === 429) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (attempt === maxRetries - 1) throw err;
      } else {
        throw err;
      }
    }
  }
};

export const withTimeout = (promise, ms = 5000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Request timed out')), ms)),
  ]);
};

export const sanitizeName = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const formatPrice = (price) => {
  return price.toLocaleString('id-ID');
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