import { useEffect, useId, useRef, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  NDA_CHECKBOX_LABEL,
  NDA_ITEMS,
  NDA_TITLE,
  NDA_VERSION,
} from '../constants/ndaConfig.js';

export default function NdaConfirmModal({
  open,
  isSubmitting = false,
  errorMessage = '',
  onCancel,
  onConfirm,
}) {
  const [accepted, setAccepted] = useState(false);
  const titleId = useId();
  const checkboxId = useId();
  const modalRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setAccepted(false);
      return undefined;
    }

    const timer = window.requestAnimationFrame(() => {
      modalRef.current?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        event.stopPropagation();
        onCancel();
      }
    }

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(timer);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, isSubmitting, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop nda-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onCancel();
        }
      }}
    >
      <section
        ref={modalRef}
        className="nda-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="nda-modal-header">
          <div className="nda-modal-title-wrap">
            <span className="nda-modal-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h2 id={titleId}>{NDA_TITLE}</h2>
              <span className="nda-version-tag">Phiên bản {NDA_VERSION}</span>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-button"
            aria-label="Đóng hộp thoại cam kết bảo mật"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </header>

        <div className="nda-modal-body">
          <ul className="nda-terms-list">
            {NDA_ITEMS.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>

          <label className="nda-consent-checkbox" htmlFor={checkboxId}>
            <input
              id={checkboxId}
              type="checkbox"
              checked={accepted}
              disabled={isSubmitting}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>{NDA_CHECKBOX_LABEL}</span>
          </label>

          {errorMessage && (
            <p className="form-submit-error" role="alert">
              {errorMessage}
            </p>
          )}
        </div>

        <footer className="nda-modal-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Hủy
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={!accepted || isSubmitting}
            onClick={() => onConfirm({ ndaAccepted: true, ndaVersion: NDA_VERSION })}
          >
            {isSubmitting ? 'Đang gửi...' : 'Xác nhận & gửi'}
          </button>
        </footer>
      </section>
    </div>
  );
}
