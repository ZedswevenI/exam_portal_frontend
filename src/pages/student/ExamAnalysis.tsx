import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { StudentPerformanceReport } from '../../components/StudentPerformanceReport';
import { MathText } from '../../components/MathText';

export default function ExamAnalysis() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer: number | undefined;
    setLoading(true);
    setData(null);
    async function load() {
      try {
        const report = await apiFetch(`/student/exams/${id}/result`);
        if (!active) return;
        setData(report);
        if (report.pendingPublication) timer = window.setTimeout(load, 15000);
      } catch (error) {
        console.error(error);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading exam...</div>;
  }

  if (!data) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-slate-600">Performance report not available.</p>
        <button onClick={() => navigate('/student')} className="mt-3 text-blue-600 text-sm font-semibold cursor-pointer">
          Back to Overview
        </button>
      </div>
    );
  }

  if (data.pendingPublication) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <button className="btn-secondary" onClick={() => navigate('/student/tests')}>Back to tests</button>
        <header className="glass-panel rounded-2xl p-6 space-y-2">
          <p className="text-sm font-semibold text-emerald-700">Submitted · Results pending</p>
          <h1 className="text-xl font-bold">{data.examName}</h1>
          <p className="text-sm text-slate-600">Your responses are saved. Marks, solutions and analysis will appear here when your school publishes results.</p>
        </header>
        {data.responses.map((q: any, index: number) => (
          <article key={q._id} className="glass-panel rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-500">Question {index + 1} · {q.subject}</h2>
            {q.passageText && <MathText text={q.passageText} />}
            <MathText text={q.questionText} />
            {[...(q.leftColumn || []), ...(q.rightColumn || [])].map(item => (
              <MathText key={item.key} text={item.key + '. ' + item.text} />
            ))}
            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1">
              <p className="font-semibold">Your response</p>
              {q.selectedOptions.length ? q.selectedOptions.map((key: string) => {
                const option = q.options?.find((o: any) => o.key === key);
                return <MathText key={key} text={option ? key + '. ' + option.text : key} />;
              }) : <p className="whitespace-pre-wrap">{q.numericValue || 'Not answered'}</p>}
            </div>
          </article>
        ))}
      </div>
    );
  }

  return <StudentPerformanceReport data={data} backPath="/student" />;
}
