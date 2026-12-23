import Swal from 'sweetalert2';

export function showFeedback(message: string, icon: 'success' | 'info' | 'warning' | 'error' = 'success'): void {
  void Swal.fire({
    text: message,
    icon,
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    showCloseButton: true,
    timer: 4500,
  });
}

/** An error that stays until it is closed, for a change that already looked done. */
export function showFailure(title: string, text: string): void {
  void Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonText: 'OK',
    buttonsStyling: false,
    customClass: { confirmButton: 'btn btn-primary px-4' },
  });
}

export async function showSaveSuccess(text: string): Promise<void> {
  await Swal.fire({
    title: 'Saved successfully',
    text,
    icon: 'success',
    confirmButtonText: 'Done',
    buttonsStyling: false,
    customClass: { confirmButton: 'btn btn-primary px-4' },
  });
}

export async function showSaveValidation(text: string): Promise<void> {
  await Swal.fire({
    title: 'Check the form',
    text,
    icon: 'warning',
    confirmButtonText: 'OK',
    buttonsStyling: false,
    customClass: { confirmButton: 'btn btn-primary px-4' },
  });
}
