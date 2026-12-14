import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../portals/seller/custom.css';
import './globals.css';
import { ThemeProvider } from '@/components/ui/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { PwaRegistration } from '@/components/pwa-registration';
import { GoogleAuthProvider } from '@/components/google-auth';

export const metadata: Metadata = {
  title: 'Cihuy Store — Admin & Seller Center',
  description: 'Dashboard Admin, Seller Center, dan API Fullstack Cihuy Store.',
  icons: { icon: '/BG-Logo-Aplikasi.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <GoogleAuthProvider>{children}</GoogleAuthProvider>
          <PwaRegistration />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

