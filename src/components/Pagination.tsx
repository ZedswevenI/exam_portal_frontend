import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const control = 'h-9 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus-visible:outline-blue-600';
const pageButton = 'h-8 min-w-8 rounded-lg inline-flex items-center justify-center disabled:opacity-35 enabled:hover:bg-slate-100 cursor-pointer disabled:cursor-default';


export function Pagination({ total, label, current, size, go, resize, initialSize = 10 }: {
  initialSize?: number; total: number; label: string; current: number; size: number;
  go: (page: number) => void; resize: (size: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const first = Math.max(1, Math.min(current - 2, pages - 4));
  const offset = (current - 1) * size;
  return (
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 text-xs text-slate-500">
        <span aria-live="polite">{total ? offset + 1 : 0}–{Math.min(offset + size, total)} of {total} {total === 1 && label === 'students' ? 'student' : label}</span>
        <label className="flex items-center gap-2 sm:ml-auto">Rows per page
          <select value={size} className={control + ' px-2'} onChange={e => { resize(Number(e.target.value)); }}>
            {(initialSize === 6 ? [5,6,10,25,50] : [5,10,25,50]).map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <nav aria-label={"Pages for " + label} className="flex items-center gap-1">
          <button className={pageButton} disabled={current === 1} aria-label="Previous page" onClick={() => go(current - 1)}><ChevronLeft size={16}/></button>
          {Array.from({length: Math.min(5, pages)}, (_,i) => first+i).map(n =>
            <button key={n} aria-current={current === n ? 'page' : undefined} onClick={() => go(n)}
              className={current === n ? 'size-8 rounded-lg bg-[#0B1736] text-white font-semibold' : pageButton}>{n}</button>)}
          <button className={pageButton} disabled={current === pages} aria-label="Next page" onClick={() => go(current + 1)}><ChevronRight size={16}/></button>
        </nav>
      </div>
  );
}

export function usePages<T>(items: T[], label: string, filters: unknown[], initialSize = 10) {
  const [size, setSize] = useState(initialSize);
  const [page, setPage] = useState(1);
  const key = JSON.stringify(filters);
  const [previous, setPrevious] = useState(key);
  if (key !== previous) {
    setPrevious(key);
    setPage(1);
  }
  const current = Math.min(page, Math.max(1, Math.ceil(items.length / size)));
  const offset = (current - 1) * size;
  const controls = items.length > 0 && (
    <Pagination initialSize={initialSize} total={items.length} label={label} current={current} size={size}
      go={setPage} resize={n => { setSize(n); setPage(1); }} />
  );
  return { rows: items.slice(offset, offset + size), controls, offset, current, size };
}
