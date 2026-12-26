'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  variant?: 'center' | 'drawer';
  className?: string;
  children: ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  ariaLabel,
  variant = 'center',
  className = '',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    pointerDownOutsideRef.current = e.target === dialogRef.current && isOutsideDialog(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (pointerDownOutsideRef.current && e.target === dialogRef.current && isOutsideDialog(e)) {
      pointerDownOutsideRef.current = false;
      onClose();
      return;
    }
    pointerDownOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={ariaLabel}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={
        variant === 'drawer'
          ? `drawer-right w-full max-w-md bg-[#111117] border-l border-white/10 shadow-2xl ${className}`
          : `m-auto w-[min(94vw,42rem)] rounded-2xl bg-[#111117] border border-white/10 shadow-2xl ${className}`
      }
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? children : null}
    </dialog>
  );
}
