import { Pagination } from './Pagination';
import React, { useEffect, useRef, useState } from 'react';
import { X, RefreshCw, Ban, CheckCircle, Send, UserX, Activity, ShieldAlert, History } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { notify } from './Toast';

interface Props {
  exam: any;
  onClose: () => void;
}

const VIOLATION_LABELS: Record<string, string> = {
  fullscreen_exit: 'Screen Lock Exit',
  tab_switch: 'Tab Switch',
  window_blur: 'Left Window',
  copy_paste: 'Copy/Paste'
};

export const LiveMonitorModal: React.FC<Props> = ({ exam, onClose }) => {
  const [data, setData] = useState<any>(null);
  const isLiveExam = exam.status === 'live' || exam.status === 'paused';
  const [filter, setFilter] = useState<string>('all');
  const [autoRefresh, setAutoRefresh] = useState(isLiveExam);
  const [busyStudent, setBusyStudent] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const request = useRef<AbortController | null>(null);
  const refresh = useRef(() => {});

  useEffect(() => {
    const load = () => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      apiFetch('/admin/exams/' + exam._id + '/monitor?page=' + page + '&size=' + size + '&filter=' + filter,
        { signal: controller.signal })
        .then(result => { if (!controller.signal.aborted) setData(result); })
        .catch(err => { if (!controller.signal.aborted) console.error(err); })
        .finally(() => { if (request.current === controller) request.current = null; });
    };
    refresh.current = load;
    load();
    const timer = setInterval(() => {
      if (autoRefresh && !document.hidden && !request.current) load();
    }, 5000);
    return () => { clearInterval(timer); request.current?.abort(); };
  }, [exam._id, autoRefresh, page, size, filter]);

  const handleStudentAction = async (
    studentId: string,
    action: 'disable' | 'enable' | 'unlock' | 'remove' | 'force-submit',
    studentName: string
  ) => {
    if (action === 'remove' && !confirm(`Remove ${studentName} from ${exam.examName}? Their attempt will be deleted.`)) {
      return;
    }
    if (action === 'force-submit' && !confirm(`Auto-submit ${studentName}'s exam now?`)) {
      return;
    }
    setBusyStudent(studentId);
    try {
      await apiFetch(`/admin/exams/${exam._id}/students/${studentId}/${action}`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      refresh.current();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setBusyStudent(null);
    }
  };

  const summary = data?.summary || {};
  const roster = data?.roster || [];

  const summarizeViolations = (violations: any[] = []) => {
    const counts: Record<string, number> = {};
    for (const v of violations) {
      const label = VIOLATION_LABELS[v.type] || v.type;
      counts[label] = (counts[label] || 0) + 1;
    }
    return Object.entries(counts).map(([k, v]) => `${k} (${v})`);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full p-6 shadow-xl my-8 max-h-[92vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              {isLiveExam ? (
                <Activity className="w-4 h-4 text-emerald-600" />
              ) : (
                <History className="w-4 h-4 text-blue-600" />
              )}
              <h2 className="text-lg font-bold text-slate-900">
                {exam.examName} · {isLiveExam ? 'Live Exam Monitor' : 'Exam History & Proctoring Report'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isLiveExam
                ? 'Live controls: track started & logged-in students, disable/enable, remove, or auto-submit.'
                : 'Historical summary: written vs not written students, scores, and illegal moves (screen-lock exits / tab switches).'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isLiveExam && (
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                />
                Auto-refresh (5s)
              </label>
            )}
            <button
              onClick={() => refresh.current()}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary Cards: Live Mode vs History Mode */}
        {isLiveExam ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-emerald-800">Started Exam</div>
              <div className="text-2xl font-bold text-emerald-900 mt-1 tabular-nums">{summary.startedCount ?? 0}</div>
              <div className="text-[11px] text-emerald-700">Active attempts</div>
            </div>
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-blue-800">Logged In · Not Started</div>
              <div className="text-2xl font-bold text-blue-900 mt-1 tabular-nums">{summary.loggedInNotStartedCount ?? 0}</div>
              <div className="text-[11px] text-blue-700">Online on website</div>
            </div>
            <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-violet-800">Submitted</div>
              <div className="text-2xl font-bold text-violet-900 mt-1 tabular-nums">{summary.submittedCount ?? 0}</div>
              <div className="text-[11px] text-violet-700">Completed</div>
            </div>
            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-rose-800">Disabled</div>
              <div className="text-2xl font-bold text-rose-900 mt-1 tabular-nums">{summary.disabledCount ?? 0}</div>
              <div className="text-[11px] text-rose-700">Blocked</div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-amber-800">Illegal Moves</div>
              <div className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">{summary.totalViolations ?? 0}</div>
              <div className="text-[11px] text-amber-700">{summary.illegalMovesStudentsCount ?? 0} student(s)</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-blue-800">Written</div>
              <div className="text-2xl font-bold text-blue-900 mt-1 tabular-nums">{summary.writtenCount ?? 0}</div>
              <div className="text-[11px] text-blue-700">of {summary.totalStudents ?? 0} students</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-slate-600">Not Written</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.notWrittenCount ?? 0}</div>
              <div className="text-[11px] text-slate-500">Absent / not attempted</div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-amber-800">Flagged Students</div>
              <div className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">{summary.illegalMovesStudentsCount ?? 0}</div>
              <div className="text-[11px] text-amber-700">Made illegal moves</div>
            </div>
            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5">
              <div className="text-xs font-medium text-rose-800">Total Illegal Moves</div>
              <div className="text-2xl font-bold text-rose-900 mt-1 tabular-nums">{summary.totalViolations ?? 0}</div>
              <div className="text-[11px] text-rose-700">Screen-lock exits & tab switches</div>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(isLiveExam
            ? [
                { key: 'all', label: `All (${summary.totalStudents ?? 0})` },
                { key: 'in_progress', label: `Started (${summary.startedCount ?? 0})` },
                { key: 'logged_in_not_started', label: `Logged In · Not Started (${summary.loggedInNotStartedCount ?? 0})` },
                { key: 'submitted', label: `Submitted (${summary.submittedCount ?? 0})` },
                { key: 'disabled', label: `Disabled (${summary.disabledCount ?? 0})` },
                { key: 'illegal', label: `Illegal Moves (${summary.illegalMovesStudentsCount ?? 0})` }
              ]
            : [
                { key: 'all', label: `All (${summary.totalStudents ?? 0})` },
                { key: 'written', label: `Written (${summary.writtenCount ?? 0})` },
                { key: 'not_written', label: `Not Written (${summary.notWrittenCount ?? 0})` },
                { key: 'illegal', label: `Illegal Moves (${summary.illegalMovesStudentsCount ?? 0})` }
              ]
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => { setPage(1); setFilter(t.key); }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                filter === t.key
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left [&_td]:align-middle">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-3">Student</th>
                {isLiveExam && <th className="py-3 px-3">Presence</th>}
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">{isLiveExam ? 'Progress' : 'Score & Accuracy'}</th>
                <th className="py-3 px-3">Screen activity</th>
                {isLiveExam && <th className="py-3 px-3 text-right">Admin Controls</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {roster.length === 0 ? (
                <tr>
                  <td colSpan={isLiveExam ? 6 : 4} className="py-8 text-center text-slate-400">
                    No students match this filter.
                  </td>
                </tr>
              ) : (
                roster.map((st: any) => {
                  const vSummary = summarizeViolations(st.violations);
                  return (
                    <tr key={st.studentId}>
                      <td className="py-3 px-3">
                        <div className="min-w-28 max-w-48 break-words font-semibold text-slate-900">{st.name}</div>
                        <div className="max-w-48 break-words text-[11px] text-slate-500">
                          {st.rollNo} · {st.batchName}
                        </div>
                      </td>
                      {isLiveExam && (
                        <td className="py-3 px-3">
                          {st.isLoggedIn ? (
                            <span className="inline-flex whitespace-nowrap items-center gap-1.5 text-emerald-700 font-semibold">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              Logged in
                            </span>
                          ) : (
                            <span className="inline-flex whitespace-nowrap items-center gap-1.5 text-slate-400">
                              <span className="w-2 h-2 rounded-full bg-slate-300" />
                              Offline
                            </span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-3">
                        {st.examState === 'in_progress' && (
                          <span className="inline-flex items-center whitespace-nowrap leading-4 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                            Started
                          </span>
                        )}
                        {st.examState === 'locked' && (
                          <span className="inline-flex items-center whitespace-nowrap leading-4 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-300">
                            {(st.violations || []).some((v: any) => v.type === 'tab_switch' || v.type === 'window_blur')
                              ? 'Locked · Tab Switch'
                              : 'Locked · Screen Exit'}
                          </span>
                        )}
                        {st.examState === 'not_started' && (
                          <span className="inline-flex items-center whitespace-nowrap leading-4 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-semibold">
                            {isLiveExam ? 'Not Started' : 'Not Written'}
                          </span>
                        )}
                        {st.examState === 'submitted' && (
                          <span className="inline-flex items-center whitespace-nowrap leading-4 px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 font-semibold border border-violet-200">
                            {isLiveExam ? 'Submitted' : 'Written'} {st.submittedByAdmin ? '(Auto)' : ''}
                          </span>
                        )}
                        {st.examState === 'disabled' && (
                          <span className="inline-flex items-center whitespace-nowrap leading-4 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                            Disabled
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {st.examState === 'submitted'
                          ? `${st.obtainedMarks ?? 0} marks (${st.accuracy ?? 0}%)`
                          : st.examState === 'in_progress'
                          ? `${st.answeredCount} / ${st.totalQuestions} answered`
                          : '—'}
                      </td>
                      <td className="py-3 px-3">
                        {st.violationCount > 0 ? (
                          <div className="min-w-28 space-y-1">
                            <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              {st.violationCount} {st.violationCount === 1 ? 'violation' : 'violations'}
                            </span>
                            <div className="text-[11px] text-slate-500">{vSummary.map(item => <div key={item}>{item}</div>)}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Clean (0)</span>
                        )}
                      </td>
                      {isLiveExam && (
                        <td className="py-3 px-3 whitespace-nowrap text-right">
                          <div className="inline-flex whitespace-nowrap items-center gap-1.5 [&>button]:h-7">
                            {st.isDisabled ? (
                              <button
                                disabled={busyStudent === st.studentId}
                                onClick={() => handleStudentAction(st.studentId, 'enable', st.name)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle className="w-3 h-3" /> Enable
                              </button>
                            ) : (
                              <button
                                disabled={busyStudent === st.studentId}
                                onClick={() => handleStudentAction(st.studentId, 'disable', st.name)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" /> Disable
                              </button>
                            )}

                            {st.examState === 'locked' && (
                              <button
                                disabled={busyStudent === st.studentId}
                                onClick={() => handleStudentAction(st.studentId, 'unlock', st.name)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle className="w-3 h-3" /> Resume
                              </button>
                            )}

                            {st.examState === 'in_progress' && (
                              <button
                                disabled={busyStudent === st.studentId}
                                onClick={() => handleStudentAction(st.studentId, 'force-submit', st.name)}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="w-3 h-3" /> Auto-Submit
                              </button>
                            )}

                            <button
                              disabled={busyStudent === st.studentId}
                              onClick={() => handleStudentAction(st.studentId, 'remove', st.name)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Remove student from exam"
                            >
                              <UserX className="w-3 h-3" /> Remove
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination label="students" current={data?.page || 1} size={size} total={data?.total || 0}
          go={setPage} resize={n => { setSize(n); setPage(1); }} />
      </div>
    </div>
  );
};
