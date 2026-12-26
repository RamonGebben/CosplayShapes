import { useEffect, useRef } from 'react';

/**
 * Drives a native `<dialog>` as a modal from an `open` flag: shows it when
 * the flag turns on and closes it when it turns off. Pass the returned ref
 * and `onClose` to the dialog. `onClose` tells the owner when the dialog
 * closed itself, such as on Escape, and stays quiet when the owner closed
 * it, so the two never fight.
 */
export const useModalDialog = (open: boolean, onClose: () => void) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return {
    ref,
    onClose: () => {
      if (open) onClose();
    },
  };
};
