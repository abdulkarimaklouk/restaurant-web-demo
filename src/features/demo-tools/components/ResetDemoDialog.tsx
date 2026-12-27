import React, { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, X } from 'lucide-react';
import './ResetDemoDialog.css';

export interface ResetDemoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReset: () => void;
}

export const ResetDemoDialog: React.FC<ResetDemoDialogProps> = ({
  isOpen,
  onClose,
  onConfirmReset,
}) => {
  const { t } = useTranslation('demo');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  // Synchronize native modal <dialog> open/close state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      // Focus the safe action (Cancel) for destructive confirmation per Modern Web Guidance
      requestAnimationFrame(() => {
        cancelBtnRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native closedby="any" support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    const returnVal = dialog?.returnValue || '';
    if (dialog) {
      dialog.returnValue = '';
    }
    if (returnVal === 'confirm') {
      onConfirmReset();
    }
    onClose();
  };

  const handleRequestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close('cancel');
    } else {
      onClose();
    }
  };

  const handleConfirmClick = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close('confirm');
    } else {
      onConfirmReset();
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="reset-demo-dialog"
      className="reset-demo-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleDialogClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="reset-dialog-surface">
        <button
          type="button"
          className="reset-dialog-close-btn"
          onClick={handleRequestClose}
          aria-label={t('reset.closeAria')}
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="reset-dialog-icon-circle" aria-hidden="true">
          <RotateCcw size={22} strokeWidth={2.2} />
        </div>

        <h1 id={titleId} className="reset-dialog-title">
          {t('reset.dialogTitle')}
        </h1>

        <p id={descId} className="reset-dialog-desc">
          {t('reset.dialogDesc')}
        </p>

        <div className="reset-dialog-actions">
          <button
            ref={cancelBtnRef}
            type="button"
            id="btn-cancel-reset-demo"
            className="reset-dialog-cancel-btn"
            onClick={handleRequestClose}
            autoFocus
          >
            {t('reset.cancelBtn')}
          </button>
          <button
            type="button"
            id="btn-confirm-reset-demo"
            className="reset-dialog-confirm-btn"
            onClick={handleConfirmClick}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{t('reset.confirmBtn')}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
};
