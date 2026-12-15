import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from '@/components/legacy-head';
import { GoogleAuthProvider } from '@/components/google-auth';
import { Toaster } from 'sonner';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <HelmetProvider>
        <GoogleAuthProvider>
          <BrowserRouter>
            <App />
            <Toaster />
          </BrowserRouter>
        </GoogleAuthProvider>
      </HelmetProvider>
    </React.StrictMode>
  );
}
