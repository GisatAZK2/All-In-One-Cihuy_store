/**
 * Resolves the URL for Seller Center / Admin portal hosted by backend-admin.
 * Uses VITE_BACKEND_URL when configured, or falls back to port 4000 during local dev on port 3000/5173.
 */
export function getSellerPortalUrl(path = '/seller-portal/login') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const configuredBase = (
    import.meta.env.VITE_BACKEND_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  ).replace(/\/$/, '');

  if (configuredBase) {
    return `${configuredBase}${normalizedPath}`;
  }

  if (
    typeof window !== 'undefined' &&
    ['3000', '3001', '3002', '5173'].includes(window.location.port)
  ) {
    return `${window.location.protocol}//${window.location.hostname}:4000${normalizedPath}`;
  }

  return normalizedPath;
}

