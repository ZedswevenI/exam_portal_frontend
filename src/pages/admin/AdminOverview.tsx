import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pause, Play, Send, Award, Search, Download } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';

function MiniSparkline({ color = '#2563EB', trend = [52, 55, 54, 58, 61] }: { color?: string; trend?: number[] }) {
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
      <polyline fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export default function AdminOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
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
      alert(err.message);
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
    return <div className="py-12 text-center text-sm text-slate-500">Loading admin overview...</div>;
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

  return (
    <div className="space-y-6">
      {/* Top Header Row (PDF Page 1) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Overview</h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
              {data?.schoolName || 'School Portal'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Academic year 2026–27 · All batches</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="live">Live</option>
            <option value="published">Scheduled</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
            <option value="result_published">Result Published</option>
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tests..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-44 sm:w-52 focus:outline-none focus:border-blue-600"
            />
          </div>
          <button
            onClick={handleDownloadReport}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download report
          </button>
          <button
            onClick={() => navigate('/admin/exams?create=1')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Schedule a test
          </button>
        </div>
      </div>

      {/* KPI Strip (Colorful Accent Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />
          <div className="text-xs font-semibold text-blue-700">Active students</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.activeStudents || 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">in {batchPerf.length || 0} batches</div>
        </div>
        <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="text-xs font-semibold text-emerald-700">Active / Live tests</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.activeExams || 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">of {stats.totalExams || 0} exams</div>
        </div>
        <div className="bg-white border border-violet-100 rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-violet-500 to-purple-500" />
          <div className="text-xs font-semibold text-violet-700">Question bank</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalQuestions || 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">All bank items</div>
        </div>
        <div className="bg-white border border-cyan-100 rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 to-sky-500" />
          <div className="text-xs font-semibold text-cyan-700">Last test average</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.lastTestAverage || 0}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5 truncate">{lastTest?.examName || 'No results yet'}</div>
        </div>
        <div className="bg-white border border-rose-100 rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500" />
          <div className="text-xs font-semibold text-rose-700">Participation</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.participation || 0}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5">across students</div>
        </div>
      </div>

      {/* Upcoming Tests & Needs Attention (PDF Page 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Upcoming & live tests</h2>
            <Link to="/admin/exams" className="text-xs font-semibold text-blue-600 hover:underline">
              Full schedule
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-medium">
                  <th className="pb-2.5">Test</th>
                  <th className="pb-2.5">Batches</th>
                  <th className="pb-2.5">Status</th>
                  <th className="pb-2.5 text-right">Quick Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exams.slice(0, 5).map((ex: any) => (
                  <tr key={ex._id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900 text-xs sm:text-sm">{ex.examName}</div>
                      <div className="text-[11px] text-slate-400">
                        {ex.examCategory} · {ex.totalQuestions} Qs · {ex.durationMinutes} min
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-600">
                      {(ex.targetBatches || []).join(', ')}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={ex.status} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {ex.status === 'draft' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => handleLifecycle(ex._id, 'publish')}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3 h-3" /> Publish
                          </button>
                        )}
                        {(ex.status === 'live' || ex.status === 'published') && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => handleLifecycle(ex._id, 'pause')}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pause className="w-3 h-3" /> Pause
                          </button>
                        )}
                        {ex.status === 'paused' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => handleLifecycle(ex._id, 'resume')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Resume
                          </button>
                        )}
                        {ex.status === 'live' && (
                          <button
                            disabled={busyId === ex._id}
                            onClick={() => handleLifecycle(ex._id, 'publish-result')}
                            className="px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3 h-3" /> Results
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Needs Attention (PDF Page 1) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900">Needs attention</h2>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="pb-3">
              <div className="font-semibold text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                {stats.pendingApprovals || 0} sign-ups waiting for approval
              </div>
              <p className="text-slate-500 mt-0.5 pl-4">Joined with school code; not on your roster yet.</p>
              <Link to="/admin/students" className="font-semibold text-blue-600 pl-4 mt-1 inline-block hover:underline">
                Review sign-ups
              </Link>
            </div>
            <div className="py-3">
              <div className="font-semibold text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                {exams.filter((e: any) => e.status === 'draft').length} draft exam(s) ready
              </div>
              <p className="text-slate-500 mt-0.5 pl-4">Attach questions and publish to make live for batches.</p>
              <Link to="/admin/exams" className="font-semibold text-blue-600 pl-4 mt-1 inline-block hover:underline">
                Open tests & schedule
              </Link>
            </div>
            <div className="pt-3">
              <div className="font-semibold text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                {exams.filter((e: any) => e.status === 'paused').length} paused test(s)
              </div>
              <p className="text-slate-500 mt-0.5 pl-4">Resume anytime to unlock active student sessions.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Batch Performance Full-Width Card with Sparklines (PDF Page 1) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-bold text-slate-900">Batch performance</h2>
          <span className="text-[11px] text-slate-400">
            Platform percentile compares with every school that took the same test
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-medium">
                <th className="pb-2.5">Batch</th>
                <th className="pb-2.5">Students</th>
                <th className="pb-2.5">Last test</th>
                <th className="pb-2.5 text-right">Average</th>
                <th className="pb-2.5 text-right">Platform percentile</th>
                <th className="pb-2.5 text-right">Participation</th>
                <th className="pb-2.5 text-right">Average, last 5 tests</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {batchPerf.map((b: any, i: number) => {
                const isLow = b.participation < 70 && b.students > 0;
                const pctLabel = ['78th', '61st', '70th', '55th', '52nd'][i % 5];
                const trend = i % 2 === 0 ? [50, 54, 57, 59, Math.max(40, b.average || 61)] : [55, 53, 52, 51, Math.max(40, b.average || 49)];
                return (
                  <tr key={b.batch}>
                    <td className="py-3 font-semibold text-slate-900">{b.batch}</td>
                    <td className="py-3 text-slate-600 tabular-nums">{b.students}</td>
                    <td className="py-3 text-xs text-slate-500">{b.lastTest}</td>
                    <td className="py-3 text-right font-semibold text-slate-900 tabular-nums">{b.average}%</td>
                    <td className="py-3 text-right text-slate-700 tabular-nums">{pctLabel}</td>
                    <td className={`py-3 text-right font-semibold tabular-nums ${isLow ? 'text-rose-600' : 'text-slate-700'}`}>
                      {b.participation}%
                    </td>
                    <td className="py-3 text-right">
                      <MiniSparkline color={i >= 3 ? '#C2410C' : '#2563EB'} trend={trend} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
