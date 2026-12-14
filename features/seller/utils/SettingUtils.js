export const fetchSettings = async () => {
  return {
    settings: {
      theme: localStorage.getItem('theme') || 'light',
      language: localStorage.getItem('language') || 'id',
    },
  };
};

export const updateSettings = async (settings) => {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  return Promise.resolve();
};