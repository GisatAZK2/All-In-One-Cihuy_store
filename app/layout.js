import '../features/storefront/Custom.css'
import '../features/seller/custom.css'
import './globals.css'
import { ThemeProvider } from '@/components/ui/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { PwaRegistration } from '@/components/pwa-registration'
import { GoogleAuthProvider } from '@/components/google-auth'

export const metadata = {
  title: 'Cihuy Store',
  description: 'Marketplace, Seller Center, dan Admin Cihuy Store.',
  icons: { icon: '/BG-Logo-Aplikasi.svg' },
}

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <GoogleAuthProvider>
            {children}
          </GoogleAuthProvider>
          <PwaRegistration />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
