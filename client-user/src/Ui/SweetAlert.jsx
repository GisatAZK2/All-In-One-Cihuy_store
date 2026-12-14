import Swal from 'sweetalert2';
import { useEffect, useRef } from 'react';

const SweetAlert = ({
  icon,
  title,
  text,
  confirmButtonText = 'OK',
  timer,
  timerProgressBar,
  willClose,
  onClose,
}) => {
  const isAlertOpen = useRef(false);

  useEffect(() => {
    if (!isAlertOpen.current) {
      isAlertOpen.current = true;

      Swal.fire({
        icon,
        title,
        text,
        confirmButtonText,
        timer,
        timerProgressBar,
        background: '#ffffff',
        backdrop: 'rgba(0,0,0,0.4)',
        allowOutsideClick: true, 
        allowEscapeKey: true,
        customClass: {
          popup: 'bg-white rounded-lg shadow-lg text-sm sm:text-sm max-w-[90vw] sm:max-w-md p-4 sm:p-4',
          title: 'text-base sm:text-lg font-semibold font-inter text-gray-800',
          htmlContainer: 'text-sm sm:text-sm font-inter text-gray-700',
          confirmButton:
            'px-4 py-2 sm:px-5 sm:py-2.5 text-sm font-medium font-inter rounded-md bg-[#FBBF24] text-white hover:brightness-90 transition-all duration-200',
          cancelButton:
            'px-4 py-2 sm:px-5 sm:py-2.5 text-sm font-medium font-inter rounded-md bg-[#ef4444] text-white hover:brightness-90 transition-all duration-200',
        },
      }).then((result) => {
        isAlertOpen.current = false;
        if (result.isConfirmed || result.isDismissed) {
          if (willClose) willClose();
          onClose();
        }
      }).catch((error) => {
        console.error('SweetAlert2 error:', error);
        isAlertOpen.current = false;
        onClose();
      });
    }

    return () => {
      if (isAlertOpen.current) {
        Swal.close();
        isAlertOpen.current = false;
      }
    };
  }, [icon, title, text, confirmButtonText, timer, timerProgressBar, willClose, onClose]);

  return null;
};

export default SweetAlert;
