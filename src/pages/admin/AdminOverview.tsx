import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Database,
  Download,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  TrendingUp,
  Users
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { notify } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge';

function MiniSparkline({ color = '#1E3A8A', trend = [52, 55, 54, 58, 61] }: { color?: string; trend?: number[] }) {
  const min = Math.min(...trend) - 5;
  const max = Math.max(...trend) + 5;
  const pts = trend
    .map((v, i) => {
      const x = (i / (trend.length - 1)) * 72;
      const y = 20 - ((v - min) / (max - min || 1)) * 18;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg width="74" height="22" className="inline-block overflow-visible">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export default function AdminOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<{
    examId: string;
    examName: string;
    action: 'publish' | 'pause' | 'resume' | 'publish-result';
  } | null>(null);
  const navigate = useNavigate();

  const loadOverview = () => {
    apiFetch('/admin/overview')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleLifecycle = async (examId: string, action: 'publish' | 'pause' | 'resume' | 'publish-result') => {
    setBusyId(examId);
    try {
      await apiFetch(`/admin/exams/${examId}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ goLiveNow: true })
      });
      loadOverview();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadReport = () => {
    const rows = [
      ['Batch', 'Students', 'Last Test', 'Average %', 'Participation %'],
      ...(data?.batchPerformance || []).map((b: any) => [b.batch, b.students, b.lastTest, b.average, b.participation])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'competeedu-overview-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading overview...</div>;
  }

  const stats = data?.stats || {};
  const exams = (data?.exams || [])
    .filter((e: any) => !statusFilter || e.status === statusFilter)
    .filter((e: any) =>
      !searchQuery ||
      e.examName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.examCode.toLowerCase().includes(searchQuery.toLowerCase())
    );
  const batchPerf = data?.batchPerformance || [];
  const lastTest = data?.lastTestSummary;

  const kpiCards = [
    {
      label: 'Active Students',
      value: stats.activeStudents || 0,
      sub: `in ${batchPerf.length || 0} batches`,
      icon: Users,
      iconBg: 'bg-[#EEF3FA] text-[#0B1736]'
    },
    {
      label: 'Live Tests',
      value: stats.activeExams || 0,
      sub: `of ${stats.totalExams || 0} exams`,
      icon: Activity,
      iconBg: 'bg-emerald-50 text-emerald-700'
    },
    {
      label: 'Question Bank',
      value: stats.totalQuestions || 0,
      sub: 'Verified items',
      icon: Database,
      iconBg: 'bg-indigo-50 text-indigo-700'
    },
    {
      label: 'Last Test Avg',
      value: `${stats.lastTestAverage || 0}%`,
      sub: lastTest?.examName || 'No results yet',
      icon: TrendingUp,
      iconBg: 'bg-amber-50 text-[#9A7222]'
    },
    {
      label: 'Participation',
      value: `${stats.participation || 0}%`,
      sub: 'Across students',
      icon: BarChart3,
      iconBg: 'bg-sky-50 text-sky-700'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
            Overview
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">Academic Year 2026–27 · {data?.schoolName || 'School Portal'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white/90 text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="live">Live</option>
            <option value="published">Scheduled</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
            <option value="result_published">Result Published</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tests..."
              className="h-9 pl-9 pr-4 rounded-full border border-slate-200/80 bg-white/90 text-xs text-[#0B1736] placeholder:text-slate-400 w-44 sm:w-52 focus:bg-white focus:outline-none transition"
            />
          </div>

          <button onClick={handleDownloadReport} className="btn-secondary">
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Report
          </button>

          <button onClick={() => navigate('/admin/exams?create=1')} className="btn-primary">
            <Plus className="w-4 h-4 text-[#E5B94E]" />
            Schedule Test
          </button>
        </div>
      </div>

      {/* Unified Frosted Glass KPI Strip */}
      <div className="glass-panel rounded-2xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/60">
        {kpiCards.map((card) => (
          <div key={card.label} className="p-5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">{card.label}</div>
              <div className="font-mono-num text-2xl font-bold text-[#0B1736] mt-1.5">
                {card.value}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">{card.sub}</div>
            </div>
            <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <card.icon className="w-4 h-4" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-bold text-[#0B1736]">Upcoming &amp; Live Tests</h2>
            <Link
              to="/admin/exams"
              className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1736] bg-[#EEF3FA] px-3 py-1.5 rounded-full transition"
            >
              Full Schedule
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200/70 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3">Test</th>
                  <th className="pb-3">Batches</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {exams.slice(0, 5).map((ex: any) => (
                  <tr key={ex._id} className="hover:bg-[#EEF3FA]/45 transition">
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-[#0B1736] text-xs sm:text-sm">{ex.examName}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {ex.examCategory} · {ex.totalQuestions} Qs · {ex.durationMinutes} min
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 text-xs text-slate-600">
                      {(ex.targetBatches || []).join(', ')}
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusBadge status={ex.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {ex.status === 'draft' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => setPendingConfirm({ examId: ex._id, examName: ex.examName, action: 'publish' })}
                            className="px-3 py-1.5 rounded-full bg-[#EEF3FA] hover:bg-[#0B1736] text-[#0B1736] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Send className="w-3 h-3" /> Publish
                          </button>
                        )}
                        {(ex.status === 'live' || ex.status === 'published') && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => setPendingConfirm({ examId: ex._id, examName: ex.examName, action: 'pause' })}
                            className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Pause className="w-3 h-3" /> Pause
                          </button>
                        )}
                        {ex.status === 'paused' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => handleLifecycle(ex._id, 'resume')}
                            className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Resume
                          </button>
                        )}
                        {ex.status === 'live' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => setPendingConfirm({ examId: ex._id, examName: ex.examName, action: 'publish-result' })}
                            className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Award className="w-3 h-3" /> Results
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {exams.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                      No exams scheduled yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B1736]">Needs Attention</h2>
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#EEF3FA]/70">
              <div className="font-semibold text-[#0B1736] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                {stats.pendingApprovals || 0} pending sign-ups
              </div>
              <p className="text-slate-500 mt-1 pl-4">Students waiting for roster approval.</p>
              <Link to="/admin/students" className="font-semibold text-[#1E3A8A] pl-4 mt-1.5 inline-block hover:underline">
                Review students
              </Link>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#EEF3FA]/70">
              <div className="font-semibold text-[#0B1736] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E3A8A] shrink-0" />
                {exams.filter((e: any) => e.status === 'draft').length} draft exam(s)
              </div>
              <p className="text-slate-500 mt-1 pl-4">Attach questions and publish to batches.</p>
              <Link to="/admin/exams" className="font-semibold text-[#1E3A8A] pl-4 mt-1.5 inline-block hover:underline">
                Open schedule
              </Link>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#EEF3FA]/70">
              <div className="font-semibold text-[#0B1736] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#C89B3C] shrink-0" />
                {exams.filter((e: any) => e.status === 'paused').length} paused test(s)
              </div>
              <p className="text-slate-500 mt-1 pl-4">Resume anytime to unlock student sessions.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h2 className="font-display text-base font-bold text-[#0B1736]">Batch Performance</h2>
          <span className="text-[11px] text-slate-400">Cross-school percentile comparison</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200/70 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-3">Batch</th>
                <th className="pb-3">Students</th>
                <th className="pb-3">Last Test</th>
                <th className="pb-3 text-right">Average</th>
                <th className="pb-3 text-right">Percentile</th>
                <th className="pb-3 text-right">Participation</th>
                <th className="pb-3 text-right">Trend (Last 5)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80 text-xs sm:text-sm">
              {batchPerf.map((b: any, i: number) => {
                const isLow = b.participation < 70 && b.students > 0;
                const pctLabel = b.percentile !== null && b.percentile !== undefined ? `${b.percentile}%` : '—';
                const trend: number[] = Array.isArray(b.trend) ? b.trend : [];
                return (
                  <tr key={b.batch} className="hover:bg-[#EEF3FA]/45 transition">
                    <td className="py-3.5 font-semibold text-[#0B1736]">{b.batch}</td>
                    <td className="py-3.5 text-slate-600 font-mono-num">{b.students}</td>
                    <td className="py-3.5 text-xs text-slate-500">{b.lastTest}</td>
                    <td className="py-3.5 text-right font-semibold text-[#0B1736] font-mono-num">{b.average}%</td>
                    <td className="py-3.5 text-right text-slate-600 font-mono-num">{pctLabel}</td>
                    <td className={`py-3.5 text-right font-semibold font-mono-num ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {b.participation}%
                    </td>
                    <td className="py-3.5 text-right">
                      {trend.length >= 2 ? (
                        <MiniSparkline color={i >= 3 ? '#C89B3C' : '#1E3A8A'} trend={trend} />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {batchPerf.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    No batch performance data yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmDialog
        open={!!pendingConfirm}
        title={
          pendingConfirm?.action === 'publish-result'
            ? `Publish Results for "${pendingConfirm.examName}"?`
            : pendingConfirm?.action === 'pause'
            ? `Pause "${pendingConfirm.examName}"?`
            : `Publish "${pendingConfirm?.examName}" Live?`
        }
        description={
          pendingConfirm?.action === 'publish-result'
            ? 'All active attempts will be evaluated and students will immediately see their scorecards and solutions.'
            : pendingConfirm?.action === 'pause'
            ? 'Active student sessions will be temporarily locked until you resume the exam.'
            : 'Students in the assigned batches will immediately be able to start this exam.'
        }
        confirmLabel={
          pendingConfirm?.action === 'publish-result'
            ? 'Publish Results'
            : pendingConfirm?.action === 'pause'
            ? 'Pause Exam'
            : 'Publish Live'
        }
        variant={pendingConfirm?.action === 'pause' ? 'warning' : 'primary'}
        busy={!!busyId}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          if (!pendingConfirm) return;
          const { examId, action } = pendingConfirm;
          setPendingConfirm(null);
          await handleLifecycle(examId, action);
        }}
      />
    </div>
  );
}
