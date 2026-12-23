import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Download,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  BookOpen,
  Lightbulb,
  X,
  Users,
  CreditCard
} from 'lucide-react';
import { MathText } from './MathText';
import { useAuth } from '../lib/auth';
import { apiFetch } from '../lib/api';
import { notify } from './Toast';

interface Props {
  data: any;
  backPath: string;
}

type SubTab = 'summary' | 'question_wise' | 'questions' | 'analysis' | 'comparison';

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}m ${secs}s`;
}

function pct(num: number, den: number) {
  if (!den || den <= 0) return '0%';
  return `${Math.max(0, Math.round((num / den) * 100))}%`;
}

export function StudentPerformanceReport({ data, backPath }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SubTab>('summary');
  const [viewQuestion, setViewQuestion] = useState<any>(null);
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});
  const [gradingId, setGradingId] = useState<string | null>(null);

  const { exam, attempt, student, leaderboard = [], detailedQuestions = [] } = data;
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(
    () => new Set(detailedQuestions.filter((q: any) => q.isBookmarked).map((q: any) => q._id))
  );

  const handleGradeSubjective = async (questionId: string) => {
    const raw = gradeInputs[questionId];
    const marks = Number(raw);
    if (raw === undefined || raw === '' || !Number.isFinite(marks)) return;
    setGradingId(questionId);
    try {
      await apiFetch(`/admin/exams/${exam._id}/attempts/${attempt._id}/grade`, {
        method: 'PUT',
        body: JSON.stringify({ questionId, marksAwarded: marks })
      });
      window.location.reload();
    } catch (err: any) {
      notify.error(err.message || 'Failed to save grade');
    } finally {
      setGradingId(null);
    }
  };

  const toggleBookmark = async (questionId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
    try {
      const res = await apiFetch('/student/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ questionId, examId: exam?._id })
      });
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res.bookmarked) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
    } catch {
      // revert on failure
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (next.has(questionId)) next.delete(questionId);
        else next.add(questionId);
        return next;
      });
    }
  };
  const studentName = student?.name || 'Student';
  const rollNo = student?.rollNo || '—';
  const batchName = student?.batchName || student?.classLevel || '—';

  const correctCount = attempt?.correctCount || 0;
  const wrongCount = attempt?.wrongCount || 0;
  const skippedCount = attempt?.skippedCount || 0;
  const totalQ = correctCount + wrongCount + skippedCount || detailedQuestions.length || 1;

  // Donut chart stroke-dasharray math (r=52, C=326.73)
  const C = 2 * Math.PI * 52;
  const correctLen = (correctCount / totalQ) * C;
  const wrongLen = (wrongCount / totalQ) * C;
  const skippedLen = (skippedCount / totalQ) * C;

  const sectionSummary = attempt?.sectionSummary || [];
  const totalTimeSpent = detailedQuestions.reduce((sum: number, q: any) => sum + (q.timeSpentSeconds || 0), 0);

  // Group questions by subject/section for Solutions tab
  const sectionsGrouped = detailedQuestions.reduce((acc: Record<string, any[]>, q: any) => {
    const key = q.subject || q.sectionId || 'General';
    if (!acc[key]) acc[key] = [];
    acc[key].push(q);
    return acc;
  }, {});

  const handleExportCsv = () => {
    const rows = [
      ['Q No', 'Subject', 'Type', 'Status', 'Your Answer', 'Correct Answer', 'Time (s)', 'Difficulty', 'Marks'],
      ...detailedQuestions.map((q: any) => [
        `Q${q.qNo}`,
        q.subject,
        q.questionType,
        q.isSkipped ? 'Skipped' : q.isCorrect ? 'Correct' : 'Incorrect',
        `"${String(q.studentAnswer || '---').replace(/"/g, '""')}"`,
        `"${String(q.correctAnswer || '---').replace(/"/g, '""')}"`,
        q.timeSpentSeconds || 0,
        q.difficulty || 'medium',
        q.marksAwarded ?? 0
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.examCode || 'exam'}-${rollNo}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-[#0B1736] tracking-tight leading-tight">
            Performance Report
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
            <button onClick={() => navigate(backPath)} className="text-[#0B1736] hover:underline font-semibold cursor-pointer">
              {exam?.examName}
            </button>
            <span>/</span>
            <span className="font-medium text-slate-600">{studentName} ({rollNo})</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {user?.role !== 'student' && (
            <button onClick={handleExportCsv} className="btn-secondary">
              <Download className="w-3.5 h-3.5 text-[#C89B3C]" />
              Export CSV
            </button>
          )}
          <button onClick={() => navigate(backPath)} className="btn-primary">
            <ArrowLeft className="w-3.5 h-3.5 text-[#E5B94E]" />
            Back
          </button>
        </div>
      </div>

      {/* Top Row: Student Quick Info (8 cols) + Overall Distribution Donut (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#0B1736] text-[#E5B94E] font-display text-2xl font-bold flex items-center justify-center shrink-0">
              {studentName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-slate-900">{studentName}</h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" /> {rollNo}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" /> Batch: {batchName}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-center">
              <div className="text-[11px] font-semibold text-slate-500">Rank</div>
              <div className="font-mono-num text-xl font-extrabold text-blue-600 mt-0.5">#{attempt?.rank || 1}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-center">
              <div className="text-[11px] font-semibold text-slate-500">Percentile</div>
              <div className="font-mono-num text-xl font-extrabold text-violet-600 mt-0.5">{attempt?.percentile ?? 0}%</div>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-center">
              <div className="text-[11px] font-semibold text-slate-500">Percentage</div>
              <div className="font-mono-num text-xl font-extrabold text-amber-600 mt-0.5">
                {pct(attempt?.obtainedMarks || 0, attempt?.totalMarks || 0)}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-center">
              <div className="text-[11px] font-semibold text-slate-500">Score</div>
              <div className="font-mono-num text-xl font-extrabold text-emerald-600 mt-0.5">
                {attempt?.obtainedMarks || 0}
                <span className="text-xs font-medium text-slate-400">/{attempt?.totalMarks || 0}</span>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-center col-span-2 sm:col-span-1">
              <div className="text-[11px] font-semibold text-slate-500">Accuracy</div>
              <div className="font-mono-num text-xl font-extrabold text-cyan-600 mt-0.5">
                {pct(correctCount, correctCount + wrongCount)}
              </div>
            </div>
          </div>
        </div>

        {/* Overall Distribution Donut */}
        <div className="lg:col-span-4 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-[#F5F7FB] border-b border-slate-200/70 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Overall Distribution</span>
          </div>
          <div className="p-5 flex-1 flex flex-col items-center justify-center">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                {correctLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="14"
                    strokeDasharray={`${correctLen} ${C}`}
                    strokeDashoffset={0}
                  />
                )}
                {wrongLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="14"
                    strokeDasharray={`${wrongLen} ${C}`}
                    strokeDashoffset={-correctLen}
                  />
                )}
                {skippedLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="14"
                    strokeDasharray={`${skippedLen} ${C}`}
                    strokeDashoffset={-(correctLen + wrongLen)}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-num text-lg font-extrabold text-slate-900">{totalQ}</span>
                <span className="text-[10px] text-slate-400 font-semibold">Questions</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 w-full mt-4 text-center">
              <div>
                <div className="font-mono-num text-lg font-bold text-emerald-600">{correctCount}</div>
                <div className="text-[11px] text-slate-500">Correct</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-rose-600">{wrongCount}</div>
                <div className="text-[11px] text-slate-500">Incorrect</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-amber-600">{skippedCount}</div>
                <div className="text-[11px] text-slate-500">Skipped</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200/80 rounded-2xl p-2 shadow-xs">
        {[
          { key: 'summary', label: 'General Summary' },
          { key: 'question_wise', label: 'Question Wise' },
          { key: 'questions', label: 'Solutions' },
          { key: 'analysis', label: 'Subject Wise' },
          { key: 'comparison', label: 'Rankers List' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as SubTab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === tab.key
                ? 'bg-[#132257] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL SUMMARY */}
      {activeTab === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            {/* Performance by Section */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
              <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Performance by Section</h3>
              <div className="space-y-4">
                {sectionSummary.map((sec: any) => {
                  const p = sec.totalMarks > 0 ? Math.max(0, Math.round((sec.obtainedMarks / sec.totalMarks) * 100)) : 0;
                  return (
                    <div key={sec.sectionId}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-800">{sec.subject}</span>
                        <span className="font-mono-num font-bold text-slate-900">
                          {sec.obtainedMarks} / {sec.totalMarks} ({p}%)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#132257] rounded-full transition-all" style={{ width: `${p}%` }} />
                      </div>
                    </div>
                  );
                })}
                {sectionSummary.length === 0 && (
                  <p className="text-xs text-slate-400">No section breakdown available.</p>
                )}
              </div>
            </div>

            {/* Session Details */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
              <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Session Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
                  <div className="text-[11px] text-slate-500">Completion Date</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {attempt?.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '—'}
                  </div>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-500">Total Time Spent</div>
                    <div className="font-mono-num text-sm font-bold text-blue-600 mt-0.5">
                      {formatTime(totalTimeSpent)}
                    </div>
                  </div>
                  <Clock className="w-5 h-5 text-slate-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Leaderboard Rankings */}
          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80">
              <h3 className="font-display text-sm font-bold text-slate-900">Leaderboard Rankings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 pl-5">Rank</th>
                    <th className="py-2.5">Candidate</th>
                    <th className="py-2.5 pr-5 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.slice(0, 10).map((item: any) => {
                    const isMe = String(item.studentId) === String(student?._id);
                    return (
                      <tr key={item.studentId} className={isMe ? 'bg-blue-50/70' : ''}>
                        <td className="py-2.5 pl-5 font-mono-num font-bold text-slate-900">#{item.rank}</td>
                        <td className="py-2.5">
                          <div className="font-semibold text-slate-900">{item.studentName}</div>
                          <div className="text-[10px] text-slate-400 font-mono-num">{item.rollNo}</div>
                        </td>
                        <td className="py-2.5 pr-5 text-right font-mono-num font-bold text-blue-700">
                          {item.obtainedMarks}
                        </td>
                      </tr>
                    );
                  })}
                  {leaderboard.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-400">Leaderboard unavailable</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: QUESTION WISE */}
      {activeTab === 'question_wise' && (
        <div className="space-y-5">
          {/* Time Spent Bar Chart */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Time Spent per Question (Seconds)</h3>
            <div className="flex items-end gap-1.5 h-36 overflow-x-auto pb-2 pt-4">
              {(() => {
                const maxT = Math.max(10, ...detailedQuestions.map((q: any) => q.timeSpentSeconds || 0));
                return detailedQuestions.map((q: any) => {
                  const h = Math.max(4, Math.round(((q.timeSpentSeconds || 0) / maxT) * 100));
                  const barCls = q.isSkipped
                    ? 'bg-amber-400'
                    : q.isCorrect
                    ? 'bg-emerald-500'
                    : 'bg-rose-500';
                  return (
                    <div key={q._id} className="flex flex-col items-center min-w-[24px] flex-1">
                      <div className="w-full flex items-end justify-center h-24">
                        <div
                          className={`w-4 rounded-t-md ${barCls} transition-all`}
                          style={{ height: `${h}%` }}
                          title={`Q${q.qNo}: ${q.timeSpentSeconds || 0}s`}
                        />
                      </div>
                      <span className="text-[10px] font-mono-num text-slate-500 mt-1">Q{q.qNo}</span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Detailed Question Metrics Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Detailed Question Metrics</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 pl-4">No.</th>
                    <th className="py-2.5">Subject</th>
                    <th className="py-2.5 text-center">View</th>
                    <th className="py-2.5 text-center">Status</th>
                    <th className="py-2.5 text-center">Your Ans</th>
                    <th className="py-2.5 text-center">Correct Ans</th>
                    <th className="py-2.5 text-center">Time Taken</th>
                    <th className="py-2.5 text-center">Difficulty</th>
                    <th className="py-2.5 pr-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailedQuestions.map((q: any) => (
                    <tr key={q._id} className="hover:bg-slate-50/70">
                      <td className="py-3 pl-4 font-mono-num font-bold text-slate-900">Q{q.qNo}</td>
                      <td className="py-3 text-slate-700 font-medium">{q.subject}</td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => setViewQuestion(q)}
                          className="p-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                          title="View Question"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                      <td className="py-3 text-center">
                        {q.isSkipped ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">Skipped</span>
                        ) : q.isCorrect ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">Correct</span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold">Incorrect</span>
                        )}
                      </td>
                      <td className="py-3 text-center font-mono-num font-bold">
                        <span className={q.isSkipped ? 'text-slate-400' : q.isCorrect ? 'text-emerald-700' : 'text-rose-600'}>
                          {q.studentAnswer || '---'}
                        </span>
                      </td>
                      <td className="py-3 text-center font-mono-num font-bold text-slate-800">
                        {q.correctAnswer || '---'}
                      </td>
                      <td className="py-3 text-center font-mono-num text-slate-500">{q.timeSpentSeconds || 0}s</td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">{q.difficulty || 'medium'}</span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-num font-bold">
                        <span className={(q.marksAwarded ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                          {(q.marksAwarded ?? 0) >= 0 ? `+${q.marksAwarded ?? 0}` : q.marksAwarded}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SOLUTIONS */}
      {activeTab === 'questions' && (
        <div className="space-y-6">
          {Object.entries(sectionsGrouped).map(([subj, qs]) => (
            <div key={subj} className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#132257] bg-white border border-slate-200 px-3 py-1 rounded-full">
                  {subj}
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {(qs as any[]).map((q) => (
                <div key={q._id} className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
                  {/* Question Header */}
                  <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className="font-mono-num font-extrabold text-blue-700">QUESTION {q.qNo}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 capitalize">
                        {String(q.questionType || 'mcq_single').replace('_', ' ')}
                      </span>
                      <span className="text-slate-500 font-mono-num inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {q.timeSpentSeconds || 0}s
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-mono-num font-bold px-2.5 py-0.5 rounded-lg ${
                          (q.marksAwarded ?? 0) >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {(q.marksAwarded ?? 0) >= 0 ? `+${q.marksAwarded ?? 0}` : q.marksAwarded} pt
                      </span>
                      {q.isSkipped ? (
                        <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold">SKIPPED</span>
                      ) : q.isCorrect ? (
                        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-bold">CORRECT</span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-lg bg-rose-600 text-white font-bold">INCORRECT</span>
                      )}
                      {user?.role === 'student' && (
                        <button
                          type="button"
                          onClick={() => toggleBookmark(q._id)}
                          title={bookmarkedIds.has(q._id) ? 'Remove bookmark' : 'Bookmark for revision'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                            bookmarkedIds.has(q._id)
                              ? 'bg-[#0B1736] text-[#E5B94E] shadow-2xs'
                              : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0B1736] hover:border-slate-300'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarkedIds.has(q._id) ? 'fill-[#E5B94E]' : ''}`} />
                          <span>{bookmarkedIds.has(q._id) ? 'Bookmarked' : 'Bookmark'}</span>
                        </button>
                      )}
                      {user?.role !== 'student' && q.questionType === 'subjective' && attempt?._id && (
                        <div className="inline-flex items-center gap-1.5 ml-1">
                          <input
                            type="number"
                            step="0.5"
                            placeholder={String(q.marksAwarded ?? 0)}
                            value={gradeInputs[q._id] ?? ''}
                            onChange={(e) => setGradeInputs((prev) => ({ ...prev, [q._id]: e.target.value }))}
                            className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs font-mono-num bg-white"
                          />
                          <button
                            type="button"
                            disabled={gradingId === q._id}
                            onClick={() => handleGradeSubjective(q._id)}
                            className="px-2.5 py-1 rounded-lg bg-[#0B1736] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {gradingId === q._id ? '...' : 'Grade'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-4">
                    {q.passageText && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border-l-4 border-blue-600 text-xs text-slate-700">
                        <div className="font-bold text-blue-700 mb-1 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" /> Passage
                        </div>
                        <MathText text={q.passageText} />
                      </div>
                    )}

                    <div className="text-sm sm:text-base text-slate-900">
                      <MathText text={q.questionText} />
                    </div>

                    {q.options?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt: any) => {
                          const isKey = opt.isCorrect || opt.key === q.correctAnswer;
                          const mineList = String(q.studentAnswer || '').split(',').map((s) => s.trim());
                          const isMine = mineList.includes(opt.key);
                          return (
                            <div
                              key={opt.key}
                              className={`p-3 rounded-xl border text-sm flex items-center justify-between ${
                                isKey
                                  ? 'border-emerald-500 bg-emerald-50/70'
                                  : isMine
                                  ? 'border-rose-400 bg-rose-50/70'
                                  : 'border-slate-200 bg-slate-50/40'
                              }`}
                            >
                              <span>
                                <strong className="mr-2">({opt.key})</strong>
                                <MathText text={opt.text} />
                              </span>
                              {isKey && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                              {!isKey && isMine && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {(!q.options || q.options.length === 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                          <div className="text-slate-400 font-bold uppercase text-[10px]">Your Answer</div>
                          <div className="font-mono-num font-bold text-sm mt-0.5 text-slate-900">
                            {q.isSkipped ? '— Skipped —' : q.studentAnswer || '—'}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/60">
                          <div className="text-emerald-700 font-bold uppercase text-[10px]">Correct Answer</div>
                          <div className="font-mono-num font-bold text-sm mt-0.5 text-emerald-800">
                            {q.correctAnswer || '—'}
                          </div>
                        </div>
                      </div>
                    )}

                    {q.solutionText && (
                      <div className="p-4 rounded-xl bg-emerald-50/60 border-l-4 border-emerald-600 text-sm text-slate-800">
                        <div className="text-xs font-bold text-emerald-700 mb-1 flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5" /> Solution
                        </div>
                        <MathText text={q.solutionText} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: SUBJECT WISE */}
      {activeTab === 'analysis' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
          <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Detailed Subject Matrix</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pl-4">Subject Name</th>
                  <th className="py-2.5 text-center">Total Qns</th>
                  <th className="py-2.5 text-center">Attempted</th>
                  <th className="py-2.5 text-center">Correct / Wrong</th>
                  <th className="py-2.5 text-center">Time Spent</th>
                  <th className="py-2.5 text-center">Marks Index</th>
                  <th className="py-2.5 pr-4 text-center">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sectionSummary.map((sr: any) => {
                  const attempted = (sr.correctCount || 0) + (sr.wrongCount || 0);
                  return (
                    <tr key={sr.sectionId}>
                      <td className="py-3 pl-4 font-bold text-slate-900">{sr.subject}</td>
                      <td className="py-3 text-center font-mono-num">{sr.totalQuestions}</td>
                      <td className="py-3 text-center font-mono-num font-semibold">{attempted}</td>
                      <td className="py-3 text-center font-mono-num">
                        <span className="text-emerald-700 font-bold">{sr.correctCount}</span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-rose-600 font-bold">{sr.wrongCount}</span>
                      </td>
                      <td className="py-3 text-center font-mono-num text-slate-500">{formatTime(sr.timeSpentSeconds)}</td>
                      <td className="py-3 text-center">
                        <div className="font-mono-num font-bold text-blue-700">
                          {sr.obtainedMarks}/{sr.totalMarks}
                        </div>
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full mx-auto mt-1 overflow-hidden">
                          <div className="h-full bg-blue-600" style={{ width: pct(sr.obtainedMarks, sr.totalMarks) }} />
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-mono-num font-semibold text-slate-800">
                          {pct(sr.correctCount, attempted)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: RANKERS LIST */}
      {activeTab === 'comparison' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
          <h3 className="font-display text-sm font-bold text-slate-900 mb-4">Top Performance Benchmarks</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pl-4">Rank</th>
                  <th className="py-2.5">Student Name</th>
                  <th className="py-2.5">Roll No</th>
                  <th className="py-2.5 text-center">Batch</th>
                  <th className="py-2.5 pr-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((item: any) => {
                  const isMe = String(item.studentId) === String(student?._id);
                  return (
                    <tr key={item.studentId} className={isMe ? 'bg-blue-50/70' : ''}>
                      <td className="py-3 pl-4 font-mono-num font-extrabold text-slate-900">#{item.rank}</td>
                      <td className="py-3 font-bold text-slate-900">{item.studentName}</td>
                      <td className="py-3 font-mono-num text-slate-500">{item.rollNo || '—'}</td>
                      <td className="py-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-medium">
                          {item.batchName || 'N/A'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-num font-extrabold text-blue-700 text-sm">
                        {item.obtainedMarks}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Question Modal */}
      {viewQuestion && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setViewQuestion(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="font-display font-bold text-slate-900">
                Question {viewQuestion.qNo} · {viewQuestion.subject}
              </div>
              <div className="flex items-center gap-2">
                {user?.role === 'student' && (
                  <button
                    type="button"
                    onClick={() => toggleBookmark(viewQuestion._id)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      bookmarkedIds.has(viewQuestion._id)
                        ? 'bg-[#0B1736] text-[#E5B94E]'
                        : 'bg-slate-100 text-slate-600 hover:text-[#0B1736]'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${bookmarkedIds.has(viewQuestion._id) ? 'fill-[#E5B94E]' : ''}`} />
                    <span>{bookmarkedIds.has(viewQuestion._id) ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>
                )}
                <button onClick={() => setViewQuestion(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="text-sm text-slate-900">
              <MathText text={viewQuestion.questionText} />
            </div>
            {viewQuestion.solutionText && (
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-slate-800">
                <div className="font-bold text-emerald-700 mb-1">Solution (Key: {viewQuestion.correctAnswer})</div>
                <MathText text={viewQuestion.solutionText} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
