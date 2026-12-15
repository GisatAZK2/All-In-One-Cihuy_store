export const useHandleDropdownSelect = (setSelectedOption, onToggle) => {
  return (option, event) => {
    event.stopPropagation();
    setSelectedOption(option);
    onToggle();
  };
};