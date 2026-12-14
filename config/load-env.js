const path = require('path')
const dotenv = require('dotenv')
const root = path.resolve(__dirname, '..')

dotenv.config({ path: path.join(root, '.env') })

// Do not import Vite's exposed withdrawal secret or Railway token into this process.
delete process.env.VITE_WITHDRAW_SECRET
delete process.env.NEXT_PUBLIC_RAILWAY_API_TOKEN

function useLegacyValue(target, source) {
  if (!process.env[target] && process.env[source]) process.env[target] = process.env[source]
}
useLegacyValue('NEXT_PUBLIC_API_KEY', 'VITE_API_KEY_URL')
useLegacyValue('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'VITE_GOOGLE_CLIENT_ID')
useLegacyValue('NEXT_PUBLIC_RECAPTCHA_SITE_KEY', 'VITE_RECAPTCHA_SITE_KEY')
useLegacyValue('NEXT_PUBLIC_FACEBOOK_URL', 'VITE_FB_URL')
useLegacyValue('NEXT_PUBLIC_INSTAGRAM_URL', 'VITE_IG_URL')
useLegacyValue('NEXT_PUBLIC_TWITTER_URL', 'VITE_TWITTER_URL')
useLegacyValue('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')
useLegacyValue('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY')
useLegacyValue('NEXT_PUBLIC_RAILWAY_SERVICE_ID', 'RAILWAY_SERVICE_ID')
process.env.NEXT_PUBLIC_API_URL ||= ''