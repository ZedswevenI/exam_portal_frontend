import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'primary' | 'warning' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel
}) => {
  if (!open) return null;

  const isDanger = variant === 'danger';
  const isWarn = variant === 'warning';

  return (
    <div
      className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-[90] flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="glass-modal rounded-[28px] max-w-md w-full p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isDanger
                  ? 'bg-rose-50 text-rose-600'
                  : isWarn
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-[#EEF3FA] text-[#0B1736]'
              }`}
            >
              {isDanger || isWarn ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[#C89B3C]" />
              )}
            </div>
            <h3 className="font-display text-lg font-bold text-[#0B1736]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`h-10 px-5 rounded-full text-xs font-semibold text-white shadow-md transition cursor-pointer disabled:opacity-60 ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : isWarn
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] hover:brightness-110'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
