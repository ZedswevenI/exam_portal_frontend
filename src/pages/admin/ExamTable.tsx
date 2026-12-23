import { Pagination } from '../../components/Pagination';
import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Search, CalendarDays, X } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';

const statuses = [
  ['', 'All tests'], ['live', 'Live'], ['published', 'Scheduled'], ['paused', 'Paused'],
  ['draft', 'Draft'], ['ended', 'Ended'], ['result_published', 'Results']
];
const columns = [
  ['examName', 'Test'], ['scheduledStart', 'Schedule'], ['durationMinutes', 'Duration'],
  ['attemptCount', 'Attempts'], ['status', 'Status']
] as const;
type SortKey = typeof columns[number][0];
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const control = 'h-9 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus-visible:outline-blue-600';

interface Props {
  exams: any[];
  categories: string[];
  loading: boolean;
  primary: (exam: any) => React.ReactNode;
  actions: (exam: any) => React.ReactNode;
}

export function ExamTable({ exams, categories, loading, primary, actions }: Props) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<SortKey>('scheduledStart');
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [expanded, setExpanded] = useState('');
  const resetPage = () => { setPage(1); setExpanded(''); };
  const clear = () => { setSearch(''); setCategory(''); setStatus(''); resetPage(); };
  const query = search.trim().toLowerCase();
  const matches = exams.filter(e => (!category || e.examCategory === category) &&
    [e.examName, e.examCode, ...(e.targetBatches || [])].some(v => v?.toLowerCase().includes(query)));
  const rows = matches.filter(e => !status || e.status === status).sort((a,b) => {
    if (sort === 'scheduledStart' && (!a[sort] || !b[sort])) return Number(!!b[sort]) - Number(!!a[sort]);
    const delta = sort === 'durationMinutes' || sort === 'attemptCount'
      ? (a[sort] || 0) - (b[sort] || 0)
      : String(a[sort] || '').localeCompare(String(b[sort] || ''), undefined, { numeric: true });
    return ascending ? delta : -delta;
  });
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const offset = (current - 1) * size;
  const go = (n: number) => { setPage(n); setExpanded(''); };

  return (
    <section aria-label="Exam schedule" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm text-[#0B1736]">
      <div className="flex gap-5 px-5 overflow-x-auto border-b border-slate-200">
        {statuses.map(([key, label]) => (
          <button key={key} aria-pressed={status === key} onClick={() => { setStatus(key); resetPage(); }}
            className={`flex items-center gap-1.5 py-4 whitespace-nowrap border-b-2 text-xs font-semibold cursor-pointer ${status === key ? 'border-[#C89B3C] text-[#0B1736]' : 'border-transparent text-slate-500 hover:text-blue-800'}`}>
            {label}<span className={`px-1.5 rounded-md text-[11px] tabular-nums ${status === key ? 'bg-[#0B1736] text-white' : 'bg-slate-100'}`}>
              {key ? matches.filter(e => e.status === key).length : matches.length}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <label className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-400"/>
          <input type="search" aria-label="Search tests" placeholder="Search by test, code or batch" value={search}
            onChange={e => { setSearch(e.target.value); resetPage(); }} className={control + ' w-full pl-9 pr-3'} />
        </label>
        <select aria-label="Exam category" className={control + ' px-3'} value={category} onChange={e => { setCategory(e.target.value); resetPage(); }}>
          <option value="">All categories</option>
          {[...new Set([...categories, ...exams.map(e => e.examCategory).filter(Boolean)])].map(c => <option key={c}>{c}</option>)}
        </select>
        {(search || status || category) && <button onClick={clear} className="flex items-center gap-1 text-xs font-semibold text-blue-800 cursor-pointer"><X size={14}/>Clear filters</button>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-xs tabular-nums">
          <thead className="bg-slate-50 text-slate-500 border-y border-slate-200">
            <tr>
              {columns.map(([key,label]) => {
                const Icon = sort !== key ? ArrowUpDown : ascending ? ArrowUp : ArrowDown;
                return <th key={key} scope="col" className="px-3 first:pl-5" aria-sort={sort !== key ? 'none' : ascending ? 'ascending' : 'descending'}>
                  <button onClick={() => { setSort(key); setAscending(sort === key ? !ascending : true); resetPage(); }}
                    className="flex items-center gap-1 py-3 uppercase tracking-wider text-[10px] cursor-pointer hover:text-blue-800">
                    {label}<Icon size={12} className={sort === key ? 'text-blue-800' : 'text-slate-400'}/>
                  </button>
                </th>;
              })}
              <th scope="col" className="pr-5 text-right uppercase tracking-wider text-[10px]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading || !rows.length ? <tr><td colSpan={6} className="text-center py-14 text-slate-500">
              <CalendarDays className="mx-auto mb-3 text-slate-400"/>
              {loading ? 'Loading tests…' : exams.length ? 'No tests match your filters.' : 'Create your first exam to see it here.'}
            </td></tr> : rows.slice(offset, offset + size).map(ex => {
              const start = ex.scheduledStart && new Date(ex.scheduledStart);
              const end = ex.scheduledEnd && new Date(ex.scheduledEnd);
              const open = expanded === ex._id;
              return <React.Fragment key={ex._id}>
                <tr className={open ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}>
                  <th scope="row" className="pl-5 pr-3 py-4 max-w-xs break-words font-normal">
                    <div className="text-[13px] font-bold">{ex.examName}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{ex.examCode} · {ex.examCategory}</div>
                    <div className="text-[11px] text-slate-500">{ex.targetBatches?.join(', ') || 'No batches assigned'}</div>
                  </th>
                  <td className="px-3 whitespace-nowrap">
                    {start ? <><div className="font-semibold">{date.format(start)}</div><div className="mt-1 text-slate-500">{time.format(start)}</div></> : 'Unscheduled'}
                    {end && <div className="text-slate-500 text-[11px]">Ends {start && date.format(start) === date.format(end) ? '' : date.format(end)} {time.format(end)}</div>}
                  </td>
                  <td className="px-3 whitespace-nowrap">{ex.durationMinutes} min<div className="text-[11px] mt-1 text-slate-500">{ex.linkedQuestionCount ?? ex.totalQuestions} Qs · {ex.totalMarks} marks</div></td>
                  <td className="px-3 text-center font-semibold">{ex.attemptCount || 0}</td>
                  <td className="px-3 whitespace-nowrap"><StatusBadge status={ex.status}/></td>
                  <td className="pr-5 pl-2">
                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {primary(ex)}
                      <button aria-label={'More actions for ' + ex.examName} aria-expanded={open} title="More actions"
                        onClick={() => setExpanded(open ? '' : ex._id)} className="p-2 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-100">
                        <ChevronDown size={14} className={open ? 'rotate-180' : ''}/>
                      </button>
                    </div>
                  </td>
                </tr>
                {open && <tr><td colSpan={6} className="bg-slate-50 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {actions(ex)}
                    {ex.calculatorType && ex.calculatorType !== 'none' && <span className="text-slate-500">Calculator · {ex.calculatorType}</span>}
                  </div>
                </td></tr>}
              </React.Fragment>;
            })}
          </tbody>
        </table>
      </div>
      <Pagination total={rows.length} current={current} size={size} label="tests"
        go={go} resize={n => { setSize(n); resetPage(); }} />
    </section>
  );
}
