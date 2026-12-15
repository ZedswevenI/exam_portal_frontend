import React from 'react';

const STATUS_MAP: Record<string, { label: string; classes: string; dot?: string }> = {
  live: {
    label: 'Live',
    classes: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-xs',
    dot: 'bg-white animate-pulse'
  },
  published: {
    label: 'Scheduled',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500'
  },
  paused: {
    label: 'Paused',
    classes: 'bg-amber-50 text-amber-800 border-amber-300',
    dot: 'bg-amber-500'
  },
  draft: {
    label: 'Draft',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400'
  },
  ended: {
    label: 'Ended',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500'
  },
  result_published: {
    label: 'Result Published',
    classes: 'bg-violet-50 text-violet-700 border-violet-200',
    dot: 'bg-violet-500'
  }
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cfg = STATUS_MAP[status] || STATUS_MAP.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.classes}`}>
      {cfg.dot && <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />}
      {cfg.label}
    </span>
  );
};
