import PropTypes from 'prop-types';
import { getButtonStyles } from '../utils/ButtonUtils';

const Button = ({ label, icon: Icon, onClick, color = 'yellow', theme = 'light', disabled = false, className = '', ariaLabel }: any) => {
  return (
    <button
      onClick={onClick}
      className={`${getButtonStyles(theme, color, disabled)} ${className}`}
      disabled={disabled}
      aria-label={ariaLabel || label}
    >
      {Icon && <Icon className="h-5 w-5" />}
      <span>{label}</span>
    </button>
  );
};

Button.propTypes = {
  label: PropTypes.string.isRequired,
  icon: PropTypes.elementType,
  onClick: PropTypes.func,
  color: PropTypes.oneOf(['yellow', 'gray', 'blue', 'red']),
  theme: PropTypes.oneOf(['light', 'dark']),
  disabled: PropTypes.bool,
  className: PropTypes.string,
  ariaLabel: PropTypes.string,
};

export default Button;