import { useEffect, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  variant?: 'default' | 'destructive';
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
  isLoading = false,
  variant = 'default',
}: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      confirmRef.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onCancel();
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-95 bg-white rounded-xl border border-[#D6D1C2] shadow-xl p-6">
        <h2 id="confirm-title" className="text-[16px] font-bold text-[#0F172A]">{title}</h2>
        {description && <p className="mt-2 text-[14px] text-[#475569] leading-snug">{description}</p>}

        <div className="mt-6 flex gap-3 justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-white text-[14px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/25 disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`h-10 px-4 rounded-lg text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 disabled:opacity-50 ${
              variant === 'destructive' ? 'bg-[#B91C1C] hover:bg-[#991B1B] focus-visible:ring-[#B91C1C]/30' : 'bg-[#1E3A5F] hover:bg-[#2B4F7E] focus-visible:ring-[#2B4F7E]/30'
            }`}
          >
            {isLoading ? 'Procesando...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
