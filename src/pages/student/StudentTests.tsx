import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, PlayCircle, BarChart3, PauseCircle, Search, FileText, Award } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';

const TRACK_BADGES: Record<string, string> = {
  'JEE Main': 'bg-blue-50 text-blue-700 border-blue-200/80',
  'JEE Advanced': 'bg-violet-50 text-violet-700 border-violet-200/80',
  Practice: 'bg-amber-50 text-amber-700 border-amber-200/80'
};

export default function StudentTests() {
  const [searchParams] = useSearchParams();
  const [exams, setExams] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('track') || '');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch('/student/exams')
      .then((res) => setExams(res.exams || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = exams.filter((e) => {
    // Focus strictly on JEE Main, JEE Advanced, and Practice
    if (e.examCategory === 'NEET') return false;
    const matchSearch =
      e.examName.toLowerCase().includes(search.toLowerCase()) ||
      e.examCode.toLowerCase().includes(search.toLowerCase()) ||
      e.examCategory.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (categoryFilter && e.examCategory !== categoryFilter) return false;
    if (filter === 'live') return e.status === 'live' || e.status === 'paused';
    if (filter === 'completed') return ['submitted', 'evaluated'].includes(e.myAttempt?.status);
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
            School Exams &amp; Assessments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Attempt live school tests or review your published scorecards.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mock tests..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
          />
        </div>
      </div>

      {/* Track Tabs + Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl p-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: '', label: 'All Tracks' },
            { key: 'JEE Main', label: 'JEE Main' },
            { key: 'JEE Advanced', label: 'JEE Advanced' }
          ].map((tr) => (
            <button
              key={tr.key || 'all-tracks'}
              onClick={() => setCategoryFilter(tr.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                categoryFilter === tr.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tr.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `All (${filtered.length})` },
            { key: 'live', label: 'Live & Active' },
            { key: 'completed', label: 'Attempted' }
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filter === t.key
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Test Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-white border border-slate-200/80 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center">
          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">No matching tests found</p>
          <p className="text-xs text-slate-500 mt-1">Try switching tracks or clearing your search filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((ex) => {
            const att = ex.myAttempt;
            const isSubmitted = att && ['submitted', 'evaluated'].includes(att.status);
            const badgeCls = TRACK_BADGES[ex.examCategory] || 'bg-blue-50 text-blue-700 border-blue-200/80';

            return (
              <div
                key={ex._id}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${badgeCls}`}>
                      {ex.examCategory} · {ex.examCode}
                    </span>
                    <StatusBadge status={ex.status} />
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-slate-900 tracking-tight">
                    {ex.examName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {ex.description || 'NTA-pattern computer-based mock test'}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 font-mono-num">
                      <Clock className="w-3.5 h-3.5 text-blue-600" /> {ex.durationMinutes} mins
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 font-mono-num">
                      {ex.totalQuestions} Qs
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70 font-mono-num">
                      {ex.totalMarks} Marks
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  {isSubmitted ? (
                    <>
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-emerald-600" />
                        <span className="font-mono-num text-sm font-bold text-slate-900">
                          {att.obtainedMarks} <span className="text-slate-400 font-normal">/ {att.totalMarks}</span>
                        </span>
                      </div>
                      <button
                        onClick={() => navigate(`/student/analysis/${ex._id}`)}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                        View Analysis
                      </button>
                    </>
                  ) : ex.isDisabledForMe ? (
                    <div className="w-full py-2 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center">
                      Disabled by Administrator
                    </div>
                  ) : ex.status === 'paused' ? (
                    <div className="w-full py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                      <PauseCircle className="w-4 h-4 shrink-0" />
                      Paused by Administrator
                    </div>
                  ) : ex.status === 'live' ? (
                    <button
                      onClick={() => navigate(`/exam/${ex._id}`)}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                    >
                      <PlayCircle className="w-4 h-4" />
                      {att?.status === 'in_progress' ? 'Resume Test' : 'Start Test'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium">
                      {ex.status === 'published' ? 'Scheduled · Not yet live' : 'Closed'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
