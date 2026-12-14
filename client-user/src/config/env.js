const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

export const CLIENT_ENV = {
  API_URL: metaEnv.VITE_API_URL || metaEnv.NEXT_PUBLIC_API_URL || '',
  API_KEY: metaEnv.VITE_API_KEY || metaEnv.NEXT_PUBLIC_API_KEY || '',
  GOOGLE_CLIENT_ID: metaEnv.VITE_GOOGLE_CLIENT_ID || metaEnv.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
  RECAPTCHA_SITE_KEY:
    metaEnv.VITE_RECAPTCHA_SITE_KEY || metaEnv.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '',
  FACEBOOK_URL: metaEnv.VITE_FACEBOOK_URL || metaEnv.NEXT_PUBLIC_FACEBOOK_URL || '',
  INSTAGRAM_URL: metaEnv.VITE_INSTAGRAM_URL || metaEnv.NEXT_PUBLIC_INSTAGRAM_URL || '',
  TWITTER_URL: metaEnv.VITE_TWITTER_URL || metaEnv.NEXT_PUBLIC_TWITTER_URL || '',
};

