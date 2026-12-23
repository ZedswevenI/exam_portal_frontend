import { usePages } from '../../components/Pagination';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock,
  FileText,
  ListOrdered,
  PauseCircle,
  Play,
  RefreshCw,
  Search,
  Star,
  X
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';

type ExamFilterTab = 'all' | 'open' | 'attempted' | 'published';

function formatScheduleDate(dt?: string | null) {
  if (!dt) return 'Open Window';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return 'Open Window';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function StudentTests() {
  const [searchParams] = useSearchParams();
  const [exams, setExams] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<ExamFilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('track') || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [loadError, setLoadError] = useState('');
  const loadExams = () => {
    setLoadError('');
    setLoading(true);
    apiFetch('/student/exams')
      .then((res) => setExams(res.exams || []))
      .catch(err => setLoadError(err.message || 'Could not load exams.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExams();
  }, []);

  const activeInProgressExam = exams.find(
    (e) => e.status === 'live' && e.myAttempt?.status === 'in_progress' && !e.isDisabledForMe
  );

  const openCount = exams.filter(
    (e) => e.status === 'live' && !e.isDisabledForMe && !['submitted', 'evaluated'].includes(e.myAttempt?.status)
  ).length;
  const attemptedCount = exams.filter((e) => ['submitted', 'evaluated'].includes(e.myAttempt?.status)).length;
  const publishedCount = exams.filter(
    (e) => e.status === 'result_published'
  ).length;

  const filteredExams = exams.filter((e) => {
    if (categoryFilter && e.examCategory !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (e.examName || '').toLowerCase().includes(q) ||
        (e.examCode || '').toLowerCase().includes(q) ||
        (e.examCategory || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    const isAttempted = ['submitted', 'evaluated'].includes(e.myAttempt?.status);
    if (activeTab === 'open') return e.status === 'live' && !e.isDisabledForMe && !isAttempted;
    if (activeTab === 'attempted') return isAttempted;
    if (activeTab === 'published') return e.status === 'result_published';
    return true;
  });

  const categories = Array.from(new Set(exams.map((e) => e.examCategory).filter(Boolean)));

  const pager = usePages(filteredExams, 'tests', [activeTab, categoryFilter, searchQuery], 6);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold text-[#0B1736] tracking-tight leading-tight">
            Mock Exams
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Attempt live examinations, resume active sessions, or inspect published results.
          </p>
        </div>
      </div>

      {loadError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{loadError}</p>}
      {activeInProgressExam && (
        <div className="rounded-2xl bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white p-5 shadow-lg shadow-[#0B1736]/20 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E5B94E]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Exam In Progress
            </div>
            <div className="font-display text-lg font-bold text-white">
              {activeInProgressExam.examName}
            </div>
            <div className="text-xs text-slate-300 flex items-center gap-2">
              <span className="font-mono-num px-2 py-0.5 rounded bg-white/10 text-white">
                {activeInProgressExam.examCode}
              </span>
              <span>Your answers and timer are saved automatically.</span>
            </div>
          </div>

          <button
            onClick={() => navigate(`/exam/${activeInProgressExam._id}`)}
            className="h-10 px-5 rounded-full bg-[#E5B94E] hover:bg-[#d8aa3e] text-[#0B1736] text-xs font-bold inline-flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <span>Resume Exam</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toolbar: Filter Tabs, Search & Refresh (from suguna_exam_web) */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#EEF3FA]" role="tablist" aria-label="Filter exams">
          {[
            { key: 'all' as ExamFilterTab, label: 'All', count: exams.length },
            { key: 'open' as ExamFilterTab, label: 'Live', count: openCount },
            { key: 'attempted' as ExamFilterTab, label: 'Attempted', count: attemptedCount },
            { key: 'published' as ExamFilterTab, label: 'Results', count: publishedCount }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-[#0B1736] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1736]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key ? 'bg-white/15 text-[#E5B94E]' : 'bg-white text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 1 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
            >
              <option value="">All Tracks</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exam or code..."
              className="h-9 pl-9 pr-8 rounded-full border border-slate-200/80 bg-white text-xs text-[#0B1736] placeholder:text-slate-400 w-48 sm:w-56 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search" onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={loadExams}
            disabled={loading}
            className="btn-secondary h-9 px-3.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Exam Cards Grid */}
      {loading && exams.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel rounded-2xl h-64 animate-pulse" />
          ))}
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="font-display text-base font-bold text-[#0B1736]">
            {exams.length === 0 ? 'No exams assigned yet' : 'No matching exams'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {exams.length === 0
              ? 'When your school publishes a mock test for your batch, it will appear here.'
              : 'Try switching filter tabs or clearing your search query.'}
          </p>
          {exams.length > 0 && (
            <button
              onClick={() => {
                setActiveTab('all');
                setCategoryFilter('');
                setSearchQuery('');
              }}
              className="btn-secondary h-9 text-xs mx-auto"
            >
              Show all exams
            </button>
          )}
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">
          {pager.rows.map((ex) => {
            const att = ex.myAttempt;
            const isSubmitted = att && ['submitted', 'evaluated'].includes(att.status);
            const isInProgress = att && ['in_progress', 'paused'].includes(att.status);

            return (
              <article
                key={ex._id}
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 min-w-0 flex flex-col justify-between space-y-4 hover:border-blue-300 transition"
              >
                <div className="space-y-3">
                  {/* Code & Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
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

                  {/* Title & Description */}
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0B1736] leading-snug">
                      {ex.examName}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {ex.description || `${ex.examCategory || 'Scholastic'} computer-based assessment`}
                    </p>
                  </div>

                  {/* Metrics Row */}
                  <div className="flex items-center justify-between text-xs text-slate-600 bg-[#F5F7FB] rounded-xl px-3.5 py-2.5 font-mono-num">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <strong>{ex.durationMinutes}</strong> min
                    </span>
                    <span className="w-px h-3.5 bg-slate-200" />
                    <span className="inline-flex items-center gap-1.5">
                      <ListOrdered className="w-3.5 h-3.5 text-[#0B1736]" />
                      <strong>{ex.totalQuestions}</strong> Qs
                    </span>
                    <span className="w-px h-3.5 bg-slate-200" />
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <strong>{ex.totalMarks}</strong> Marks
                    </span>
                  </div>

                  {/* Schedule Box (only shown when schedule dates exist) */}
                  {(ex.scheduledStart || ex.scheduledEnd) && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#F8FAFD] border border-slate-200/60 rounded-xl px-3 py-2">
                      <div>
                        <div className="text-slate-400 font-medium">Opens</div>
                        <div className="font-mono-num font-semibold text-[#0B1736] mt-0.5 truncate">
                          {ex.scheduledStart ? formatScheduleDate(ex.scheduledStart) : '—'}
                        </div>
                      </div>
                      <div className="border-l border-slate-200/70 pl-2.5">
                        <div className="text-slate-400 font-medium">Closes</div>
                        <div className="font-mono-num font-semibold text-[#0B1736] mt-0.5 truncate">
                          {ex.scheduledEnd ? formatScheduleDate(ex.scheduledEnd) : '—'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-1">
                  {isSubmitted || ex.status === 'result_published' ? (
                    <button
                      onClick={() => navigate(`/student/analysis/${ex._id}`)}
                      className="btn-primary w-full justify-center"
                    >
                      <BarChart3 className="w-4 h-4 text-[#E5B94E]" />
                      <span>
                        {ex.status !== 'result_published' ? 'View Responses' : isSubmitted
                          ? `View Result (${att.obtainedMarks}/${att.totalMarks})`
                          : 'View Result & Solutions'}
                      </span>
                    </button>
                  ) : ex.isDisabledForMe ? (
                    <div className="h-10 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center">
                      Disabled by Administrator
                    </div>
                  ) : ex.status === 'paused' ? (
                    <div className="h-10 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-center gap-1.5">
                      <PauseCircle className="w-4 h-4" />
                      Paused by Administrator
                    </div>
                  ) : ex.status === 'live' ? (
                    <button
                      onClick={() => navigate(`/exam/${ex._id}`)}
                      className={`w-full justify-center ${
                        isInProgress
                          ? 'h-10 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold inline-flex items-center gap-2 shadow-sm transition cursor-pointer'
                          : 'btn-primary'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isInProgress ? 'Continue Exam' : 'Start Exam'}</span>
                    </button>
                  ) : (
                    <div className="h-10 rounded-full bg-[#F5F7FB] text-slate-400 text-xs font-semibold flex items-center justify-center">
                      {ex.status === 'published' ? 'Scheduled · Opens Soon' : 'Closed'}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
          {pager.controls}
          </>
      )}
    </div>
  );
}
