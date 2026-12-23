import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

type Listener = (item: ToastItem) => void;
const listeners = new Set<Listener>();
let nextId = 1;

function emit(type: ToastType, message: string) {
  const item: ToastItem = { id: nextId++, type, message };
  listeners.forEach((fn) => fn(item));
}

export const notify = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  info: (message: string) => emit('info', message)
};

export const Toaster: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler: Listener = (item) => {
      setItems((prev) => [...prev, item]);
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== item.id));
      }, 3800);
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {items.map((t) => {
        const isErr = t.type === 'error';
        const isSuccess = t.type === 'success';
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-2xl px-4 py-3.5 shadow-[0_18px_48px_-14px_rgba(11,23,54,0.3)] backdrop-blur-xl border flex items-start gap-3 transition-all ${
              isErr
                ? 'bg-rose-950/95 border-rose-400/30 text-white'
                : isSuccess
                ? 'bg-[#0B1736]/95 border-[#E5B94E]/40 text-white'
                : 'bg-white/95 border-slate-200 text-[#0B1736]'
            }`}
          >
            {isErr ? (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-[#E5B94E] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#0B1736] shrink-0 mt-0.5" />
            )}
            <span className="text-xs font-semibold leading-snug flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
