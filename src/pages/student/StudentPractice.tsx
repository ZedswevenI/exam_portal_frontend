import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Sparkles, Search, Atom, FlaskConical, Sigma, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { MathText } from '../../components/MathText';

const SUBJECT_TABS = [
  { key: '', label: 'All Subjects', icon: Sparkles },
  { key: 'Physics', label: 'Physics', icon: Atom },
  { key: 'Chemistry', label: 'Chemistry', icon: FlaskConical },
  { key: 'Mathematics', label: 'Mathematics', icon: Sigma }
];

export default function StudentPractice() {
  const [searchParams] = useSearchParams();
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [topic, setTopic] = useState(searchParams.get('topic') || '');
  const [difficulty, setDifficulty] = useState('');
  const [search, setSearch] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadQuestions = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (topic) params.set('topic', topic);
    if (difficulty) params.set('difficulty', difficulty);
    params.set('limit', '10');
    apiFetch(`/student/practice?${params.toString()}`)
      .then((res) => setQuestions((res.questions || []).filter((q: any) => q.subject !== 'Biology')))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQuestions();
  }, [subject, topic, difficulty]);

  const visibleQuestions = questions.filter(
    (q) =>
      !search ||
      q.topic?.toLowerCase().includes(search.toLowerCase()) ||
      q.questionText?.toLowerCase().includes(search.toLowerCase())
  );

  const answeredCount = visibleQuestions.filter((q) => Boolean(picked[q._id])).length;
  const correctCount = visibleQuestions.filter((q) => picked[q._id] && picked[q._id] === q.correctAnswer).length;
  const progressPct = visibleQuestions.length ? Math.round((answeredCount / visibleQuestions.length) * 100) : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header + Live Session Stats */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
              JEE Practice Hub
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Chapter-wise PYQs and instant step-by-step solutions for Physics, Chemistry &amp; Mathematics.
            </p>
          </div>

          {visibleQuestions.length > 0 && (
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2">
              <div className="text-xs">
                <span className="text-slate-500">Session: </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {answeredCount}/{visibleQuestions.length}
                </span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="text-xs">
                <span className="text-slate-500">Correct: </span>
                <span className="font-mono-num font-bold text-emerald-600">{correctCount}</span>
              </div>
              {answeredCount > 0 && (
                <button
                  onClick={() => setPicked({})}
                  title="Reset session answers"
                  className="text-slate-400 hover:text-slate-700 cursor-pointer ml-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Session Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {SUBJECT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = subject === tab.key && !topic;
              return (
                <button
                  key={tab.key || 'all'}
                  onClick={() => {
                    setTopic('');
                    setSubject(tab.key);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
            >
              <option value="">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter topic..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs w-40 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>
      </div>

      {topic && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-blue-800">
          <span>
            Drilling focus topic: <strong>{topic}</strong>
          </span>
          <button onClick={() => setTopic('')} className="font-semibold underline cursor-pointer">
            Clear filter
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200/80 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : visibleQuestions.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center text-sm text-slate-500">
          No practice questions match your current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((q, idx) => {
            const ans = picked[q._id];
            const isCorrect = ans && ans === q.correctAnswer;
            return (
              <div
                key={q._id}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                      Q{idx + 1}
                    </span>
                    <span className="font-semibold text-blue-600">{q.subject}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600 font-medium">{q.topic}</span>
                  </div>
                  <span
                    className={`uppercase px-2.5 py-0.5 rounded-md text-[10px] font-bold tracking-wider ${
                      q.difficulty === 'hard'
                        ? 'bg-rose-50 text-rose-700'
                        : q.difficulty === 'medium'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {q.difficulty}
                  </span>
                </div>

                <div className="text-sm sm:text-base text-slate-900 leading-relaxed">
                  <MathText text={q.questionText} />
                </div>

                {q.options?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt: any) => {
                      const isSel = ans === opt.key;
                      const isKey = opt.key === q.correctAnswer || opt.isCorrect;
                      let cls = 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 bg-white';
                      let keyBadgeCls = 'bg-slate-100 text-slate-700';
                      if (ans) {
                        if (isKey) {
                          cls = 'border-emerald-500 bg-emerald-50/70';
                          keyBadgeCls = 'bg-emerald-600 text-white';
                        } else if (isSel) {
                          cls = 'border-rose-400 bg-rose-50/70';
                          keyBadgeCls = 'bg-rose-600 text-white';
                        }
                      }
                      return (
                        <button
                          key={opt.key}
                          onClick={() => setPicked((prev) => ({ ...prev, [q._id]: opt.key }))}
                          className={`p-3.5 rounded-xl border text-left text-sm flex items-center justify-between gap-2 transition cursor-pointer ${cls}`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${keyBadgeCls}`}
                            >
                              {opt.key}
                            </span>
                            <MathText text={opt.text} />
                          </span>
                          {ans && isKey && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          {ans && isSel && !isKey && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {ans && (
                  <div
                    className={`p-4 rounded-xl text-sm border ${
                      isCorrect
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-wider mb-1.5">
                      {isCorrect ? 'Correct Answer' : `Solution · Correct Option: ${q.correctAnswer}`}
                    </div>
                    <MathText text={q.solutionText || 'Detailed solution available.'} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
