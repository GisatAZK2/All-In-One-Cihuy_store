import Swal from 'sweetalert2';
import { useEffect, useRef } from 'react';

export default function HeaderSweetAlert({
  show,
  onClose,
  onConfirm,
  title = 'Konfirmasi',
  text = 'Apakah Anda yakin?',
  confirmButtonColor = '#FBBF24',
}) {
  const isAlertOpen = useRef(false);

  useEffect(() => {
    if (show && !isAlertOpen.current) {
      isAlertOpen.current = true;

      Swal.fire({
        icon: 'warning',
        title,
        text,
        showCancelButton: true,
        confirmButtonText: 'Ya',
        confirmButtonColor,
        cancelButtonText: 'Batal',
        cancelButtonColor: '#ef4444',
        allowOutsideClick: true,
        allowEscapeKey: true,
        backdrop: 'rgba(0, 0, 0, 0.3) backdrop-blur-sm',
        customClass: {
          popup: 'bg-white rounded-lg shadow-lg text-sm sm:text-base max-w-[90vw] sm:max-w-lg p-4 sm:p-6',
          title: 'text-base sm:text-lg md:text-xl font-semibold font-inter text-gray-800',
          htmlContainer: 'text-sm sm:text-base md:text-lg font-inter text-gray-700',
          confirmButton: 'px-4 py-2 sm:px-5 sm:py-2.5 md:px-6 md:py-3 text-sm sm:text-base font-medium font-inter rounded-md',
          cancelButton: 'px-4 py-2 sm:px-5 sm:py-2.5 md:px-6 md:py-3 text-sm sm:text-base font-medium font-inter rounded-md',
        },
      }).then((result) => {
        isAlertOpen.current = false;
        if (result.isConfirmed) {
          onConfirm();
        }
        onClose();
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
  }, [show, title, text, confirmButtonColor, onConfirm, onClose]);

  return null;
}