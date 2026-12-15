import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  PauseCircle,
  PlayCircle,
  Info,
  Trophy,
  Flame,
  FileText,
  BarChart3
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { StatusBadge } from '../../components/StatusBadge';

const SUBJECT_BAR_COLORS: Record<string, string> = {
  Physics: 'bg-sky-600',
  Chemistry: 'bg-emerald-600',
  Mathematics: 'bg-violet-600'
};

export default function StudentHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showInstr, setShowInstr] = useState<any>(null);

  useEffect(() => {
    apiFetch('/student/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white border border-slate-200/80 rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white border border-slate-200/80 rounded-2xl" />
          <div className="h-64 bg-white border border-slate-200/80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const nextTest = data?.nextTest;
  const lastResult = data?.lastResult;
  const exams = data?.exams || [];

  return (
    <div className="space-y-6">
      {/* Clean Workspace Header */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span>{user?.classLevel || user?.batchName || 'Student'}</span>
            {user?.rollNo && (
              <>
                <span>·</span>
                <span className="font-mono-num">Roll No: {user.rollNo}</span>
              </>
            )}
            <span>·</span>
            <span className="text-blue-600 font-semibold">
              {user?.schoolBranding?.displayName || user?.schoolName || 'School Exam Portal'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Attempt scheduled school exams and review your published scorecards.
          </p>
        </div>

        <button
          onClick={() => navigate('/student/tests')}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer"
        >
          <FileText className="w-4 h-4 text-blue-400" />
          View All Exams
        </button>
      </div>

      {/* Top Bento Row: Next Test + Last Result */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* NEXT TEST CARD */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          {nextTest ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> Next Scheduled Exam
                  </span>
                  <StatusBadge status={nextTest.status} />
                </div>

                <h2 className="font-display text-xl font-extrabold text-slate-900 tracking-tight">
                  {nextTest.examName}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-mono-num">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    {nextTest.durationMinutes} mins
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-mono-num">
                    {nextTest.totalQuestions} Questions
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-mono-num">
                    {nextTest.totalMarks} Marks
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                    {nextTest.examCategory}
                  </span>
                  {nextTest.sections
                    ?.map((s: any) => s.subject)
                    .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i)
                    .map((subj: string) => (
                      <span
                        key={subj}
                        className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md"
                      >
                        {subj}
                      </span>
                    ))}
                </div>

                {nextTest.status === 'paused' && (
                  <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                    <PauseCircle className="w-4 h-4 shrink-0" />
                    This exam is currently paused by the Administrator.
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                {nextTest.status === 'live' ? (
                  <button
                    onClick={() => navigate(`/exam/${nextTest._id}`)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition shadow-xs cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" />
                    {nextTest.myAttempt?.status === 'in_progress' ? 'Resume Exam' : 'Start Exam'}
                  </button>
                ) : (
                  <button
                    disabled
                    className="flex-1 bg-slate-100 text-slate-500 font-semibold py-2.5 px-4 rounded-xl text-sm cursor-not-allowed"
                  >
                    {nextTest.status === 'paused' ? 'Paused by Admin' : 'Scheduled · Opens Soon'}
                  </button>
                )}
                <button
                  onClick={() => setShowInstr(nextTest)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Info className="w-4 h-4 text-slate-500" />
                  Instructions
                </button>
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-800">No upcoming exams right now</p>
              <p className="text-xs text-slate-500 mt-1">Check the Exams tab for all scheduled and completed tests.</p>
            </div>
          )}
        </div>

        {/* LAST RESULT CARD */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          {lastResult ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" /> Latest Result
                </span>
                <Link
                  to={`/student/analysis/${lastResult.examId}`}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 bg-blue-50 px-3 py-1 rounded-lg transition"
                >
                  Full scorecard <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <p className="text-sm font-semibold text-slate-800">{lastResult.examName}</p>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono-num text-4xl font-extrabold text-slate-900 tracking-tight">
                  {lastResult.obtainedMarks}
                </span>
                <span className="font-mono-num text-base font-medium text-slate-400">/ {lastResult.totalMarks}</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mt-4">
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <div className="text-[11px] font-medium text-slate-500">Rank</div>
                  <div className="font-mono-num text-sm font-bold text-slate-900 mt-0.5">
                    #{lastResult.rank} <span className="text-xs font-normal text-slate-400">/ {lastResult.totalParticipants}</span>
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <div className="text-[11px] font-medium text-slate-500">Percentile</div>
                  <div className="font-mono-num text-sm font-bold text-blue-600 mt-0.5">{lastResult.percentile}</div>
                </div>
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <div className="text-[11px] font-medium text-slate-500">Accuracy</div>
                  <div className="font-mono-num text-sm font-bold text-emerald-600 mt-0.5">{lastResult.accuracy}%</div>
                </div>
              </div>

              <div className="space-y-2.5 mt-5">
                {(lastResult.sectionSummary || []).map((sec: any) => {
                  const pct = sec.totalMarks > 0 ? Math.max(0, Math.round((sec.obtainedMarks / sec.totalMarks) * 100)) : 0;
                  const barColor = SUBJECT_BAR_COLORS[sec.subject] || 'bg-blue-600';
                  return (
                    <div key={sec.sectionId}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">{sec.subject}</span>
                        <span className="font-mono-num font-bold text-slate-900">
                          {sec.obtainedMarks} / {sec.totalMarks}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-800">No exam results yet</p>
              <p className="text-xs text-slate-500 mt-1">Complete an exam to view your scorecard and subject breakdown.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent & Upcoming Exams Summary */}
      {exams.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-slate-900">Your Exams</h3>
            <Link to="/student/tests" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              See all ({exams.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {exams.slice(0, 5).map((ex: any) => {
              const att = ex.myAttempt;
              const isSubmitted = att && ['submitted', 'evaluated'].includes(att.status);
              return (
                <div key={ex._id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{ex.examName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ex.examCategory} · {ex.durationMinutes} mins · {ex.totalQuestions} Qs · {ex.totalMarks} Marks
                    </div>
                  </div>
                  {isSubmitted ? (
                    <button
                      onClick={() => navigate(`/student/analysis/${ex._id}`)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                      Scorecard ({att.obtainedMarks}/{att.totalMarks})
                    </button>
                  ) : ex.status === 'live' ? (
                    <button
                      onClick={() => navigate(`/exam/${ex._id}`)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      {att?.status === 'in_progress' ? 'Resume' : 'Start Exam'}
                    </button>
                  ) : (
                    <StatusBadge status={ex.status} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Instructions Modal */}
      {showInstr && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="font-display text-lg font-extrabold text-slate-900">{showInstr.examName} · Instructions</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 list-disc pl-5">
              {(showInstr.instructions || []).map((line: string, i: number) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowInstr(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              {showInstr.status === 'live' && (
                <button
                  onClick={() => navigate(`/exam/${showInstr._id}`)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Start Exam Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
