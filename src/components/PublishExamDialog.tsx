import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { classLabel } from './EnrollmentFields';
import { usePages } from './Pagination';
import { notify } from './Toast';

export function PublishExamDialog({ examId, onClose, onPublished }: {
  examId: string; onClose: () => void; onPublished: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
    const controller = new AbortController();
    setData(null);
    setError('');
    apiFetch('/admin/exams/' + examId + '/audience', { signal: controller.signal })
      .then(setData)
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [examId, revision]);

  const exam = data?.exam;
  const scheduled = exam?.scheduledStart && new Date(exam.scheduledStart) > new Date();
  const students: any[] = data?.students || [];
  const rows = students.filter(st => [st.name, st.rollNo, st.batchName].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())));
  const pager = usePages(rows, 'students', [search], 5);
  const reason = error || (data && (!data.totalQuestions ? 'Add questions before publishing.' :
    !students.length ? 'No eligible students. Assign approved students to the selected batches first.' : ''));
  async function publish() {
    setBusy(true);
    try {
      await apiFetch('/admin/exams/' + examId + '/publish', {
        method: 'POST', body: JSON.stringify({ reviewedIds: students.map(st => st._id) })
      });
      notify.success(scheduled ? 'Exam scheduled' : 'Exam is live');
      onPublished();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="publish-heading" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
    className="fixed m-auto w-[94vw] max-w-2xl max-h-[90vh] rounded-2xl text-[#0B1736] shadow-xl backdrop:bg-slate-950/50">
    <header className="flex justify-between items-center p-5 border-b border-slate-200">
      <h2 id="publish-heading" className="text-lg font-bold">Review students before publishing</h2>
      <button aria-label="Close preview" onClick={onClose} disabled={busy}><X size={18}/></button>
    </header>
    <div className="p-5 space-y-4 text-sm">
      {!data && !error && <p role="status">Checking student assignments…</p>}
      {exam && <>
        <div className="rounded-xl bg-slate-50 p-4 space-y-1">
          <h3 className="font-bold">{exam.examName}</h3>
          <p>{classLabel(exam.classNo)} · {exam.examCategory} · {exam.durationMinutes} min · {data.totalQuestions} questions · {data.totalMarks} marks</p>
          <p className="break-words text-slate-600">{exam.targetBatches.join(', ')}</p>
          <p className="text-blue-800 font-semibold">{scheduled ? 'Opens ' + new Date(exam.scheduledStart).toLocaleString() : 'Opens immediately'}
            {exam.scheduledEnd && ' · Closes ' + new Date(exam.scheduledEnd).toLocaleString()}</p>
        </div>
        <div className="flex flex-wrap justify-between items-center gap-3">
          <strong>{students.length} eligible {students.length === 1 ? 'student' : 'students'}</strong>
          <input type="search" aria-label="Search recipients" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Name, roll number or batch" className="border border-slate-200 rounded-lg p-2 text-xs w-56"/>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50"><tr>{['Student','Roll number','Batch'].map(c => <th key={c} className="p-3">{c}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {pager.rows.map(st => <tr key={st._id}><td className="p-3">{st.name}</td><td className="p-3">{st.rollNo}</td><td className="p-3">{st.batchName}</td></tr>)}
              {!rows.length && <tr><td colSpan={3} className="text-center p-4">No matching students</td></tr>}
            </tbody>
          </table>
          {pager.controls}
        </div>
        <p className="text-xs text-slate-600">Search only filters this preview. Exam access follows the selected batches, including later roster changes.</p>
      </>}
      {reason && <p role="alert" className="rounded-xl bg-amber-50 text-amber-900 p-3">{reason}</p>}
    </div>
    <footer className="sticky bottom-0 bg-white p-4 border-t border-slate-200 flex flex-wrap justify-end gap-2">
      <button disabled={busy} className="btn-secondary" onClick={onClose}>Back</button>
      {error ? <button className="btn-primary" onClick={() => setRevision(x => x + 1)}>Refresh preview</button> :
        <button disabled={busy || !!reason || !data} onClick={publish} className="btn-primary disabled:opacity-40">
          {busy ? 'Saving…' : scheduled ? 'Schedule exam' : 'Publish live'}
        </button>}
    </footer>
  </dialog>;
}
