
// Utility function for button styles
const getButtonStyles = (theme, color, disabled) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all';
  const colorStyles = {
    yellow: theme === 'dark' ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500' : 'bg-yellow-500 text-white hover:bg-yellow-600',
    gray: theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100 border',
    blue: theme === 'dark' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-blue-500 text-white hover:bg-blue-600',
    red: theme === 'dark' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-500 text-white hover:bg-red-600',
  };
  return `${baseStyles} ${colorStyles[color] || colorStyles.yellow} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

export { getButtonStyles };