export const getCookie = (name) => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    const cookieValue = parts.pop().split(';').shift();
    try {
      // Attempt to parse as JSON if the cookie is expected to be JSON
      return JSON.parse(decodeURIComponent(cookieValue));
    } catch {
      // Fallback to raw string if not JSON
      return decodeURIComponent(cookieValue);
    }
  }
  return null;
};

export const getSellerIdFromCookie = () => {
  const sellerInfo = getCookie('seller_info');
  if (sellerInfo && typeof sellerInfo === 'object' && sellerInfo.seller_id) {
    return String(sellerInfo.seller_id); // Ensure seller_id is a string
  }
  return null;
};