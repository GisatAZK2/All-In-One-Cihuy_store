declare global {
  interface Window {
    google?: any;
    grecaptcha?: any;
    deferredPrompt?: any;
    [key: string]: any;
  }
}

export {};

