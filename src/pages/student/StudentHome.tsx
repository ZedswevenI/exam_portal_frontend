import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  Info,
  ListOrdered,
  PauseCircle,
  Play,
  Star,
  Trophy,
  X
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { StatusBadge } from '../../components/StatusBadge';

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
        <div className="glass-panel rounded-2xl h-24" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel rounded-2xl h-64" />
          <div className="glass-panel rounded-2xl h-64" />
        </div>
      </div>
    );
  }

  const nextTest = data?.nextTest;
  const lastResult = data?.lastResult;
  const exams = data?.exams || [];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-[#0B1736] tracking-tight leading-tight">
            Welcome back, {user?.name?.split(' ')[0] || 'Scholar'}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {user?.batchName || user?.classLevel || 'Student'}
            {user?.rollNo ? ` · ${user.rollNo}` : ''}
          </p>
        </div>

        <button onClick={() => navigate('/student/tests')} className="btn-primary">
          <FileText className="w-4 h-4 text-[#E5B94E]" />
          All Mock Exams
        </button>
      </div>

      {/* Top Row: Next Scheduled Exam + Latest Result */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Next Scheduled Exam Card */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
          {nextTest ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                    {nextTest.examCode}
                  </span>
                  <StatusBadge status={nextTest.status} />
                </div>

                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B1736] tracking-tight">
                    {nextTest.examName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {nextTest.examCategory} · {nextTest.description || 'Scheduled examination'}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 bg-[#F5F7FB] rounded-xl px-4 py-3 font-mono-num">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#C89B3C]" />
                    <strong>{nextTest.durationMinutes}</strong> min
                  </span>
                  <span className="w-px h-3.5 bg-slate-200" />
                  <span className="inline-flex items-center gap-1.5">
                    <ListOrdered className="w-3.5 h-3.5 text-[#0B1736]" />
                    <strong>{nextTest.totalQuestions}</strong> Qs
                  </span>
                  <span className="w-px h-3.5 bg-slate-200" />
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-[#C89B3C]" />
                    <strong>{nextTest.totalMarks}</strong> Marks
                  </span>
                </div>

                {nextTest.status === 'paused' && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                    <PauseCircle className="w-4 h-4 shrink-0" />
                    This exam is currently paused by the Administrator.
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center gap-2.5">
                {nextTest.status === 'live' ? (
                  <button
                    onClick={() => navigate(`/exam/${nextTest._id}`)}
                    className="btn-primary flex-1 justify-center"
                  >
                    <Play className="w-3.5 h-3.5 text-[#E5B94E]" />
                    <span>{nextTest.myAttempt?.status === 'in_progress' ? 'Resume Exam' : 'Start Exam'}</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="h-10 flex-1 rounded-full bg-[#F5F7FB] text-slate-400 text-xs font-semibold cursor-not-allowed"
                  >
                    {nextTest.status === 'paused' ? 'Paused by Admin' : 'Scheduled · Opens Soon'}
                  </button>
                )}

                <button onClick={() => setShowInstr(nextTest)} className="btn-secondary">
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  Instructions
                </button>
              </div>
            </>
          ) : (
            <div className="py-10 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#EEF3FA] text-[#0B1736] flex items-center justify-center mx-auto">
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#0B1736]">No upcoming exams right now</p>
              <p className="text-xs text-slate-500">Check Mock Exams to view all scheduled and completed tests.</p>
            </div>
          )}
        </div>

        {/* Latest Result Card */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
          {lastResult ? (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A7222] bg-amber-50 px-3 py-1 rounded-full">
                    <Trophy className="w-3.5 h-3.5" /> Latest Result
                  </span>
                  <Link
                    to={`/student/analysis/${lastResult.examId}`}
                    className="btn-sm bg-[#EEF3FA] hover:bg-[#0B1736] text-[#0B1736] hover:text-white"
                  >
                    Full Report <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B1736]">{lastResult.examName}</h2>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono-num text-3xl font-extrabold text-[#0B1736]">
                      {lastResult.obtainedMarks}
                    </span>
                    <span className="font-mono-num text-sm text-slate-400">/ {lastResult.totalMarks} Marks</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 bg-[#F5F7FB] rounded-xl p-3 text-center">
                  <div>
                    <div className="text-[11px] text-slate-500">Rank</div>
                    <div className="font-mono-num text-sm font-bold text-[#0B1736] mt-0.5">
                      #{lastResult.rank} <span className="text-slate-400 font-normal">/ {lastResult.totalParticipants}</span>
                    </div>
                  </div>
                  <div className="border-x border-slate-200/70">
                    <div className="text-[11px] text-slate-500">Percentile</div>
                    <div className="font-mono-num text-sm font-bold text-[#0B1736] mt-0.5">
                      {lastResult.percentile}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Accuracy</div>
                    <div className="font-mono-num text-sm font-bold text-emerald-700 mt-0.5">
                      {lastResult.accuracy}%
                    </div>
                  </div>
                </div>
              </div>

              {lastResult.sectionSummary?.length > 0 && (
                <div className="space-y-2 pt-1">
                  {lastResult.sectionSummary.slice(0, 3).map((sec: any) => {
                    const pct = sec.totalMarks ? Math.max(0, Math.round((sec.obtainedMarks / sec.totalMarks) * 100)) : 0;
                    return (
                      <div key={sec.sectionId || sec.subject} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-[#0B1736]">{sec.subject}</span>
                          <span className="font-mono-num text-slate-500">
                            {sec.obtainedMarks}/{sec.totalMarks}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#EEF3FA] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0B1736] to-[#1E3A8A]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="py-10 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-[#C89B3C] flex items-center justify-center mx-auto">
                <Trophy className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#0B1736]">No completed results yet</p>
              <p className="text-xs text-slate-500">Submit an exam to view your scorecard and subject analytics.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Exams Strip */}
      {exams.length > 0 && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1736]">Assigned Examinations</h2>
            <Link to="/student/tests" className="btn-sm bg-[#EEF3FA] hover:bg-[#0B1736] text-[#0B1736] hover:text-white">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.slice(0, 3).map((ex: any) => {
              const att = ex.myAttempt;
              const isSubmitted = att && ['submitted', 'evaluated'].includes(att.status);
              return (
                <div key={ex._id} className="rounded-xl bg-[#F8FAFD] border border-slate-200/70 p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#0B1736] border border-slate-200/70">
                        {ex.examCode}
                      </span>
                      {isSubmitted && ex.status !== 'result_published' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Submitted
                        </span>
                      ) : (
                        <StatusBadge status={ex.status} />
                      )}
                    </div>
                    <div className="font-semibold text-sm text-[#0B1736] truncate">{ex.examName}</div>
                    <div className="text-[11px] text-slate-500 font-mono-num mt-1">
                      {ex.durationMinutes} min · {ex.totalQuestions} Qs · {ex.totalMarks} Marks
                    </div>
                  </div>
                  {isSubmitted || ex.status === 'result_published' ? (
                    <button
                      onClick={() => navigate(`/student/analysis/${ex._id}`)}
                      className="btn-sm w-full bg-[#0B1736] text-white justify-center"
                    >
                      {isSubmitted ? 'View Result' : 'View Solutions'}
                    </button>
                  ) : ex.status === 'live' ? (
                    <button
                      onClick={() => navigate(`/exam/${ex._id}`)}
                      className="btn-sm w-full bg-[#0B1736] text-white justify-center"
                    >
                      {att?.status === 'in_progress' ? 'Continue Exam' : 'Start Exam'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 text-center py-1">
                      {ex.status === 'paused' ? 'Paused' : 'Scheduled'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Instructions Modal */}
      {showInstr && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-lg w-full p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0B1736]">
                {showInstr.examName} · Instructions
              </h3>
              <button
                onClick={() => setShowInstr(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 list-disc pl-5">
              {(showInstr.instructions || []).map((line: string, idx: number) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
            <div className="flex justify-end pt-2">
              <button onClick={() => setShowInstr(null)} className="btn-primary">
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
