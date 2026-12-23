import React from 'react';

export function RecordsTable({ columns, label, children, footer }: {
  columns: string[];
  label: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table aria-label={label} className="w-full min-w-[700px] text-left text-xs text-slate-600">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>{columns.map(name => <th scope="col" className="px-4 py-3 last:text-right" key={name}>{name}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 [&>tr:hover]:bg-slate-50/70 [&_td]:px-4 [&_td]:py-4 [&_td:last-child]:text-right">
            {children}
          </tbody>
        </table>
      </div>
      {footer}
    </section>
  );
}
