import Swal from 'sweetalert2';

export const showSuccess = (title, message, onClose) => {
  Swal.fire({
    icon: 'success',
    title,
    text: message,
    showConfirmButton: true,
    showCancelButton: true,
    confirmButtonColor: '#facc15',
    didClose: () => {
      if (typeof onClose === 'function') {
        onClose();
      }
    },
  });
};

export const showError = (title, message, onClose) => {
  let modalTitle = title;
  let modalMessage = message;
  let modalOnClose = onClose;

  if (typeof title === 'object' && title !== null) {
    modalTitle = title.title;
    modalMessage = title.text || title.message;
    modalOnClose = title.onClose || onClose;
  }

  Swal.fire({
    icon: 'error',
    title: modalTitle,
    text: modalMessage,
    showConfirmButton: true,
    confirmButtonColor: '#facc15',
    timer: 3000,
    timerProgressBar: true,
    didClose: () => {
      if (typeof modalOnClose === 'function') {
        modalOnClose();
      }
    },
  });
};

export const showInfo = (title, message, onClose) => {
  Swal.fire({
    icon: 'info',
    title,
    text: message,
    showConfirmButton: true,
    confirmButtonColor: '#facc15',
    timer: 3000,
    timerProgressBar: true,
    didClose: () => {
      if (typeof onClose === 'function') {
        onClose();
      }
    },
  });
};

export const showConfirm = (title, message, onConfirm) => {
  Swal.fire({
    title,
    text: message,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Konfirmasi', 
    cancelButtonText: 'Batal',
    confirmButtonColor: '#22c55e', 
    cancelButtonColor: '#6b7280', 
    reverseButtons: true, 
  }).then((result) => {
    if (result.isConfirmed && typeof onConfirm === 'function') {
      onConfirm();
    }
  });
};

export const showConfirmDelete = (title, text, confirmButtonText, cancelButtonText) => {
  return Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmButtonText || 'Konfirmasi',
    cancelButtonText: cancelButtonText || 'Batal',
    confirmButtonColor: '#22c55e',
    cancelButtonColor: '#6b7280',
    customClass: {
      confirmButton: 'btn btn-primary',
      cancelButton: 'btn btn-secondary',
    },
  });
};
