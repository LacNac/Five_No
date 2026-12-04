import { useEffect, useRef } from 'react';
import { OctagonAlert, X } from 'lucide-react';

export default function ConfirmDeleteDialog({
  open,
  itemName,
  onConfirm,
  onCancel,
  loading = false,
  errorMessage = '',
  fallbackFocusRef,
  title = 'Xóa giáo án này?',
  itemDescription = 'giáo án',
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const loadingRef = useRef(loading);

  useEffect(() => {
    onCancelRef.current = onCancel;
    loadingRef.current = loading;
  }, [loading, onCancel]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!loadingRef.current) onCancelRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusableElements?.length) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && (document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && (document.activeElement === lastElement || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        previousFocus !== document.body &&
        previousFocus !== document.documentElement
      ) {
        previousFocus.focus();
      } else {
        fallbackFocusRef?.current?.focus();
      }
    };
  }, [fallbackFocusRef, open]);

  if (!open) return null;

  return (
    <div
      className="confirm-delete-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <section
        ref={dialogRef}
        className="confirm-delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-description"
      >
        <button
          type="button"
          className="confirm-delete-close"
          aria-label="Đóng hộp thoại"
          onClick={onCancel}
          disabled={loading}
        >
          <X size={19} />
        </button>
        <div className="confirm-delete-icon" aria-hidden="true">
          <OctagonAlert size={43} strokeWidth={2.25} />
        </div>
        <h2 id="confirm-delete-title">{title}</h2>
        <p id="confirm-delete-description">
          Bạn có chắc muốn xóa {itemDescription}
          <strong className="confirm-delete-item" title={itemName}>"{itemName}"</strong>
          Thao tác này không thể hoàn tác.
        </p>
        {errorMessage && <p className="confirm-delete-error" role="alert">{errorMessage}</p>}
        <div className="confirm-delete-actions">
          <button
            ref={cancelButtonRef}
            type="button"
            className="confirm-delete-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Hủy
          </button>
          <button
            type="button"
            className="confirm-delete-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <span className="confirm-delete-spinner" aria-hidden="true" />}
            {loading ? 'Đang xóa...' : 'Xóa'}
          </button>
        </div>
      </section>
    </div>
  );
}
