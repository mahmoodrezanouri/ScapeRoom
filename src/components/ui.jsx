import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Modal({ onClose, title, icon, children, footer, wide = false }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // مودال به body پورتال می‌شود تا موقعیت fixed آن مستقل از والدها (overflow/transform) همیشه مرکز صفحه باشد
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`modal-card ${wide ? 'modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title || 'پنجره'}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="بستن">
          ✕
        </button>
        {icon && <div className="modal-icon">{icon}</div>}
        {title && <h2 className="modal-title">{title}</h2>}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'بله، مطمئنم', cancelLabel = 'نه، برگردم', onConfirm, onCancel }) {
  return (
    <Modal
      onClose={onCancel}
      title={title}
      icon="🤔"
      footer={
        <>
          <button type="button" className="btn danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="btn ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
        </>
      }
    >
      <p className="modal-text">{message}</p>
    </Modal>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div key={toast.id} className={`toast toast-${toast.tone || 'error'}`} role="status" aria-live="polite">
      {toast.text}
    </div>
  );
}

export function Spinner({ label }) {
  return (
    <div className="spinner-wrap" role="status">
      <div className="spinner" aria-hidden="true" />
      {label && <span>{label}</span>}
    </div>
  );
}
