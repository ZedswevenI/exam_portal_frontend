import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, Clock, FileText, Info, Play, Trophy, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { StatusBadge } from '../../components/StatusBadge';

const formatDate = (value: string) => new Date(value).toLocaleString(undefined, {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
});
const submitted = (exam: any) => ['submitted', 'evaluated'].includes(exam.myAttempt?.status);
const published = (exam: any) => exam.status === 'result_published';
const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm min-w-0';

export default function StudentHome() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [instructions, setInstructions] = useState<any>(null);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function refresh() {
      if (busy) return;
      busy = true;
      try {
        const dashboard = await apiFetch('/student/dashboard', { signal: controller.signal });
        if (!controller.signal.aborted) {
          setData(dashboard);
          setError('');
        }
      } catch (err: any) {
        if (!controller.signal.aborted) setError(err.message || 'Unable to load your exams.');
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [revision]);

  const exams: any[] = data?.exams || [];
  const next = data?.nextTest;
  const result = data?.lastResult;
  const waiting = exams.filter(e => submitted(e) && !published(e));
  const upcoming = exams.filter(e => e.status === 'published' && !submitted(e) && !e.isDisabledForMe)
    .sort((a,b) => Date.parse(a.scheduledStart) - Date.parse(b.scheduledStart));
  const publishedCount = exams.filter(e => submitted(e) && published(e)).length;
  const live = next?.status === 'live';
  const topics = (data?.focusTopics || []).filter((t: any) => t.accuracy < 100);
  const sections = new Map<string, { earned: number; total: number }>();
  for (const section of result?.sectionSummary || []) {
    const scores = sections.get(section.subject) || { earned: 0, total: 0 };
    scores.earned += section.obtainedMarks;
    scores.total += section.totalMarks;
    sections.set(section.subject, scores);
  }

  return (
    <div className="space-y-5 text-[#0B1736]">
      <header className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0] || 'Student'}</h1>
          <p className="text-sm text-slate-500 mt-1">{[user?.classLevel, user?.batchName, user?.rollNo].filter(Boolean).join(' · ')}</p>
        </div>
        <Link to="/student/tests" className="btn-secondary">All exams <ArrowRight size={15}/></Link>
      </header>
      {error && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800 text-sm">
        {error} <button className="underline font-semibold" onClick={() => setRevision(v => v + 1)}>Retry</button>
      </div>}
      {!data && !error && <p role="status" className="py-10 text-center text-slate-500">Loading your exams…</p>}
      {data && <>
        <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1736] via-[#132D62] to-[#224895] p-5 sm:p-7 text-white flex flex-col justify-between gap-6">
            <div aria-hidden className="absolute -top-20 -right-20 size-64 rounded-full border border-white/10 shadow-[0_0_0_28px_#ffffff06,0_0_0_58px_#ffffff05] pointer-events-none"/>
            <div className="relative">
              <div className="flex gap-3 items-center justify-between">
                <span className="flex gap-2 items-center font-bold text-[11px] uppercase tracking-widest text-[#F0CB75]">
                  <CalendarDays size={16}/>{live ? 'Available now' : 'Up next'}
                </span>
                {next && <StatusBadge status={next.status}/>}
              </div>
              <h2 className="mt-5 text-2xl leading-tight font-bold break-words">{next?.examName || 'No upcoming exams'}</h2>
              <p className="text-sm text-blue-100 mt-2">{next ? [next.examCategory, next.examCode].join(' · ') : 'New exams will appear here when your school schedules them.'}</p>
              {next && <>
                <div className="grid grid-cols-3 divide-x divide-white/20 my-5">
                  {[[next.durationMinutes,'Minutes'],[next.totalQuestions,'Questions'],[next.totalMarks,'Max marks']].map(([value,label]) =>
                    <div key={label} className="pl-4 first:pl-0"><strong className="text-xl">{value}</strong><div className="text-xs text-blue-100">{label}</div></div>)}
                </div>
                {(live ? next.scheduledEnd : next.scheduledStart) && <p className="flex gap-2 items-center text-sm text-blue-100">
                  <Clock size={15}/>{live ? 'Closes ' + formatDate(next.scheduledEnd) : next.status === 'paused' ? 'Paused by your school' : 'Opens ' + formatDate(next.scheduledStart)}
                </p>}
              </>}
            </div>
            <div className="flex flex-wrap gap-3 items-center">
              {live && <Link to={'/exam/' + next._id} className="inline-flex gap-2 items-center rounded-full bg-[#F0C664] px-5 py-3 text-sm font-bold text-[#0B1736] hover:bg-amber-200">
                <Play size={15}/>{next.myAttempt ? 'Resume exam' : 'Start exam'}
              </Link>}
              {next ? <button onClick={() => setInstructions(next)} className="flex items-center gap-2 rounded-full px-4 py-3 border border-white/30 hover:bg-white/10 text-xs font-semibold">
                <Info size={15}/>Instructions
              </button> : <Link to="/student/tests" className="inline-flex items-center gap-2 text-sm font-semibold">Browse exams <ArrowRight size={16}/></Link>}
            </div>
          </section>
          <section className={panel + ' p-5 sm:p-6'}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold"><Trophy className="text-amber-600" size={18}/>Latest result</h2>
              {result && <Link className="text-xs font-semibold text-blue-800 hover:underline" to={'/student/analysis/' + result.examId}>Full report →</Link>}
            </div>
            {result ? <>
              <h3 className="mt-5 font-semibold break-words">{result.examName}</h3>
              <div className="mt-2 text-3xl font-bold tabular-nums">{result.obtainedMarks}<span className="text-lg font-medium text-slate-500"> / {result.totalMarks}</span></div>
              <dl className="grid grid-cols-3 gap-2 my-4 rounded-xl bg-slate-50 p-3 text-xs">
                {[[ 'Rank', '#' + result.rank ],['Percentile', result.percentile],['Accuracy', result.accuracy + '%']].map(([label,value]) =>
                  <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-bold">{value}</dd></div>)}
              </dl>
              {Array.from(sections, ([subject, score]) => <div className="mt-3" key={subject}>
                <div className="flex justify-between text-xs font-medium mb-1"><span>{subject}</span><span>{score.earned}/{score.total}</span></div>
                <div className="rounded-full bg-slate-100 h-1.5 overflow-hidden"><div className="bg-blue-700 h-full rounded-full" style={{width: Math.min(100, Math.max(0, score.earned / (score.total || 1) * 100)) + '%'}}/></div>
              </div>)}
            </> : <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto mb-3 text-slate-400" size={28}/>
              <p className="font-bold text-sm">{waiting.length ? 'Submission received' : 'No published results yet'}</p>
              <p className="text-sm text-slate-500 mt-2">Scores and solutions appear after your school publishes results.</p>
              {waiting.length > 0 && <Link to={'/student/analysis/' + waiting[0]._id} className="mt-4 btn-secondary">View responses</Link>}
            </div>}
          </section>
        </div>

        <section className={panel}>
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-bold">My exams</h2>
            <p className="text-xs mt-1 text-slate-500">{upcoming.length} scheduled · {waiting.length} awaiting results · {publishedCount} graded</p>
          </div>
          {!exams.length && <p className="p-6 text-sm text-slate-500">No exams assigned to your batch yet.</p>}
          {exams.slice().sort((a,b) => Number(published(a)) - Number(published(b))).slice(0,5).map(ex => {
            const done = submitted(ex);
            const report = published(ex) || done;
            const action = published(ex) ? done ? 'View report' : 'Solutions' : done ? 'View responses' : ex.myAttempt ? 'Resume exam' : 'Start exam';
            return <div key={ex._id} className="flex flex-wrap items-center gap-3 px-5 py-4 border-b last:border-none border-slate-100 hover:bg-slate-50">
              <FileText size={17} className="hidden sm:block text-slate-400"/>
              <div className="flex-1 min-w-40 break-words">
                <h3 className="font-semibold text-sm">{ex.examName}</h3>
                <p className="text-xs mt-1 text-slate-500">{ex.durationMinutes} min · {ex.totalQuestions} questions{ex.scheduledStart ? ' · ' + formatDate(ex.scheduledStart) : ''}</p>
              </div>
              {done && !published(ex) ? <span className="text-xs font-semibold text-amber-800">Results pending</span> :
                ex.isDisabledForMe && !report ? <span className="text-xs text-rose-700">Access paused</span> : <StatusBadge status={ex.status}/>}
              {(report || (ex.status === 'live' && !ex.isDisabledForMe)) &&
                <Link className="text-xs font-semibold text-blue-800 hover:underline py-2" to={(report ? '/student/analysis/' : '/exam/') + ex._id}>{action} →</Link>}
            </div>;
          })}
        </section>
        {topics.length > 0 && <section className={panel + ' p-5'}>
          <h2 className="font-bold mb-3">Topics to revisit</h2>
          <div className="flex flex-wrap gap-2">{topics.map((t: any) =>
            <span key={t.topic} className="text-xs font-medium rounded-lg px-3 py-2 bg-amber-50 text-amber-900">{t.subject} · {t.topic} · {t.accuracy}% accuracy</span>)}</div>
        </section>}
      </>}
      {instructions && <dialog ref={el => { if (el && !el.open) el.showModal(); }} onCancel={() => setInstructions(null)} aria-label="Exam instructions" className="fixed inset-0 m-auto max-w-lg w-[90%] rounded-2xl backdrop:bg-slate-950/50 z-50 max-h-[80vh] overflow-auto p-6">
        <button className="float-right p-1" aria-label="Close instructions" onClick={() => setInstructions(null)}><X size={18}/></button>
        <h2 className="font-bold">{instructions.examName} · Instructions</h2>
        <ol className="list-decimal pl-5 my-5 space-y-2 text-sm">{instructions.instructions?.map((line:string,i:number)=><li key={i}>{line}</li>)}</ol>
        <button className="btn-primary" onClick={() => setInstructions(null)}>Got it</button>
      </dialog>}
    </div>
  );
}
