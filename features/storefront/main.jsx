import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from '@/components/legacy-head';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './App';

const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '');

if (!clientId) {
  console.error('Google Client ID tidak ditemukan di variabel lingkungan.');
}

const root = createRoot(document.getElementById('root'));
root.render(
  <HelmetProvider>
        <GoogleOAuthProvider clientId={clientId}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
     </GoogleOAuthProvider>
  </HelmetProvider>
);