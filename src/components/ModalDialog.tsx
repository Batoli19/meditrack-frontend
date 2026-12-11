import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icons';

interface ModalDialogProps {
  open: boolean;
  eyebrow?: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}

export function ModalDialog({
  open,
  eyebrow,
  title,
  onClose,
  children,
  className,
  footer,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      triggerRef.current = document.activeElement as HTMLElement | null;
      el.showModal();
    } else if (!open && el.open) {
      el.close();
      triggerRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`modal-dialog ${className ?? ''}`}
      aria-labelledby="modal-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog__body">
        <div className="modal-dialog__header">
          {eyebrow ? (
            <span className="modal-dialog__eyebrow">{eyebrow}</span>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="modal-dialog__close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <h2 id="modal-dialog-title" className="modal-dialog__title">
          {title}
        </h2>
        <div className="modal-dialog__content">{children}</div>
        {footer !== null && (
          <div className="modal-dialog__footer">
            {footer ?? (
              <button
                type="button"
                className="auth-primary-btn"
                onClick={onClose}
              >
                Done
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
