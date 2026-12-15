
// Utility function for button styles
const getButtonStyles = (theme, color, disabled) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all';
  const colorStyles = {
    yellow: 'bg-[#F47321] text-white hover:bg-[#D96218]',
    gray: 'bg-white border-[#DCE3E9] text-[#24333C] hover:border-[#24333C] border',
    blue: 'bg-[#24333C] text-[#FFEEB3] hover:bg-[#1B272E]',
    red: 'bg-[#C82828] text-white hover:bg-[#A61E1E]',
  };
  return `${baseStyles} ${colorStyles[color] || colorStyles.yellow} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

export { getButtonStyles };