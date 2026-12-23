import { EnrollmentFields, levels } from '../../components/EnrollmentFields';
import { usePages } from '../../components/Pagination';
import React, { useEffect, useState } from 'react';
import { Check, Plus, Upload, X, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { notify } from '../../components/Toast';
import { ImportStudentsModal } from '../../components/ImportStudentsModal';

export default function AdminStudents() {
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [tab, setTab] = useState<'pending' | 'all'>('all');
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editRollNo, setEditRollNo] = useState('');
  const [editClassLevel, setEditClassLevel] = useState('');
  const [editBatchName, setEditBatchName] = useState('');
  const [editStatus, setEditStatus] = useState('approved');
  const [editPassword, setEditPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [classLevel, setClassLevel] = useState('Class 12');
  const [target, setTarget] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [batchName, setBatchName] = useState('');

  const loadStudents = () => {
    Promise.all([apiFetch('/admin/students'), apiFetch('/admin/batches')])
      .then(([sRes, bRes]) => {
        setStudents(sRes.students || []);
        setBatches(bRes.batches || []);
      })
      .catch(err => notify.error(err.message || 'Unable to load students'))
      .finally(() => setLoading(false));
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/students', {
        method: 'POST',
        body: JSON.stringify({ name, email, mobile, classLevel, batchName, preparingFor: [target] })
      });
      setShowAdd(false);
      setName('');
      setEmail('');
      setMobile('');
      setBatchName('');
      loadStudents();
    } catch (err: any) {
      notify.error(err.message);
    }
  };

  const openEditModal = (st: any) => {
    setEditingStudent(st);
    setEditName(st.name || '');
    setEditEmail(st.email || '');
    setEditMobile(st.mobile || '');
    setEditRollNo(st.rollNo || '');
    setEditTarget(batches.find(b => b.batchName === st.batchName)?.targetExam || st.preparingFor?.[0] || '');
    setEditClassLevel(st.classLevel || '');
    setEditBatchName(st.batchName === 'Unassigned' ? '' : st.batchName || '');
    setEditStatus(st.approvalStatus || 'approved');
    setEditPassword('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingEdit(true);
    try {
      await apiFetch(`/admin/students/${editingStudent._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          mobile: editMobile,
          rollNo: editRollNo,
          classLevel: editClassLevel,
          previousBatch: editingStudent.batchName,
          preparingFor: editingStudent.preparingFor?.includes(editTarget) ? editingStudent.preparingFor : [editTarget],
          batchName: editBatchName || 'Unassigned',
          approvalStatus: editStatus,
          password: editPassword || undefined
        })
      });
      setEditingStudent(null);
      loadStudents();
    } catch (err: any) {
      notify.error(err.message || 'Failed to update student');
    } finally {
      setSavingEdit(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const [processing, setProcessing] = useState(false);
  const decide = async (ids: string[], action: 'approve' | 'reject') => {
    if (processing || !ids.length) return;
    setProcessing(true);
    try {
      for (const id of ids) {
        await apiFetch('/admin/students/' + id + '/' + action, { method: 'POST', body: '{}' });
        setSelectedIds(prev => prev.filter(x => x !== id));
      }
    } catch (err: any) {
      notify.error(err.message || 'Could not update student status');
    } finally {
      loadStudents();
      setProcessing(false);
    }
  };
  const handleBulkDecision = (action: 'approve' | 'reject') =>
    decide(pager.rows.filter(st => selectedIds.includes(st._id) && st.approvalStatus === 'pending').map(st => st._id), action);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pendingCount = students.filter((s) => s.approvalStatus === 'pending').length;
  const visible = (tab === 'pending' ? students.filter((s) => s.approvalStatus === 'pending') : students)
    .filter((s) => !batchFilter || (s.batchName || 'Unassigned') === batchFilter)
    .filter((s) => !classFilter || s.classLevel === classFilter)
    .filter(
      (s) =>
        !search ||
        s.mobile?.includes(search.trim()) ||
        s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase()) ||
        s.rollNo?.toLowerCase().includes(search.toLowerCase())
    );

  const pager = usePages(visible, 'students', [tab, batchFilter, classFilter, search]);
  useEffect(() => { setSelectedIds([]); }, [pager.current, pager.size, tab, batchFilter, classFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
            Students &amp; Approvals
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {pendingCount} pending · {students.length} total students
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button onClick={() => setShowImport(true)} className="btn-secondary">
            <Upload className="w-3.5 h-3.5 text-[#C89B3C]" />
            Import Students
          </button>
          <button onClick={() => { setTarget(''); setBatchName(''); setClassLevel('Class 12'); setShowAdd(true); }} className="btn-primary">
            <Plus className="w-4 h-4 text-[#E5B94E]" />
            Add Student
          </button>
        </div>
      </div>

      {/* Segmented Tabs + Pill Filters */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 p-1 rounded-full bg-[#EEF3FA]">
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === 'all' ? 'bg-[#0B1736] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B1736]'
            }`}
          >
            Roster · {students.length}
          </button>
          <button
            onClick={() => setTab('pending')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === 'pending' ? 'bg-[#0B1736] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B1736]'
            }`}
          >
            Pending · {pendingCount}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by batch" value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Batches</option>
            <option value="Unassigned">Unassigned</option>
            {batches.filter(b => !classFilter || b.classLevel === classFilter).map((b) => (
              <option key={b._id} value={b.batchName}>{b.batchName}</option>
            ))}
          </select>
          <select
            aria-label="Filter by class" value={classFilter}
            onChange={(e) => { setClassFilter(e.target.value); setBatchFilter(''); }}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Classes</option>
            {levels.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search students" placeholder="Name, phone, email or roll no."
              className="h-9 pl-9 pr-4 rounded-full border border-slate-200/80 bg-white text-xs text-[#0B1736] placeholder:text-slate-400 w-48 focus:outline-none transition"
            />
          </div>
        </div>
      </div>

      {/* Glass Table Panel */}
      <div className="glass-panel rounded-2xl p-6">
        {selectedIds.length > 0 && (
          <div className="mb-4 px-4 py-3 rounded-2xl bg-[#EEF3FA] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0B1736]">{selectedIds.length} selected</span>
            <div className="flex gap-2">
              <button
                disabled={processing} onClick={() => handleBulkDecision('reject')}
                className="px-3.5 py-1.5 rounded-full bg-white font-semibold text-slate-700 cursor-pointer"
              >
                Reject
              </button>
              <button
                disabled={processing} onClick={() => handleBulkDecision('approve')}
                className="px-4 py-1.5 rounded-full bg-[#0B1736] text-white font-semibold cursor-pointer"
              >
                Approve {selectedIds.length}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-14 text-center text-sm text-slate-500">Loading students...</div>
        ) : visible.length === 0 ? (
          <div className="py-14 text-center text-xs text-slate-400">
            No students match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200/70 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  {tab === 'pending' && <th className="pb-3 w-8">
                    <input type="checkbox" aria-label="Select all students on this page"
                      checked={pager.rows.every(st => selectedIds.includes(st._id))}
                      onChange={e => setSelectedIds(e.target.checked ? pager.rows.map(st => st._id) : [])} />
                  </th>}
                  <th className="pb-3">Student</th>
                  <th className="pb-3">Class &amp; Exam</th>
                  <th className="pb-3">Batch</th>
                  <th className="pb-3">Approval</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 text-xs sm:text-sm">
                {pager.rows.map((st) => (
                  <tr key={st._id} className="hover:bg-[#EEF3FA]/45 transition">
                    {tab === 'pending' && (
                      <td className="py-3.5 pr-2">
                        <input
                          type="checkbox"
                          aria-label={"Select " + st.name}
                          checked={selectedIds.includes(st._id)}
                          onChange={() => toggleSelect(st._id)}
                        />
                      </td>
                    )}
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-[#0B1736] text-[#E5B94E] font-bold text-xs flex items-center justify-center shrink-0">
                          {(st.name || 'S').slice(0, 1).toUpperCase()}
                        </span>
                        <div>
                          <div className="font-semibold text-[#0B1736]">{st.name} <span className="text-xs font-normal text-slate-500">{st.rollNo}</span></div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {st.mobile || (st.email && !st.email.endsWith('@student.local') ? st.email : '')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 text-xs text-slate-600">
                      {st.classLevel} · {(st.preparingFor || []).join(', ') || batches.find(b => b.batchName === st.batchName)?.targetExam || 'General'}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                        {st.batchName || 'Unassigned'}
                      </span>
                    </td>
                    <td className="pr-3 capitalize">
                      <span className={st.approvalStatus === 'approved' ? 'text-emerald-700' : st.approvalStatus === 'pending' ? 'text-amber-700' : 'text-rose-700'}>
                        {st.approvalStatus}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {st.approvalStatus === 'pending' && (
                          <>
                            <button
                              disabled={processing} onClick={() => decide([st._id], 'reject')}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                            >
                              Reject
                            </button>
                            <button
                              disabled={processing} onClick={() => decide([st._id], 'approve')}
                              className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => openEditModal(st)}
                          title="Edit student"
                          className="px-3 py-1.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-[#0B1736] text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3 text-[#C89B3C]" /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && pager.controls}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-lg w-full p-5 sm:p-7 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">Add New Student</h2>
              <button
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email *</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Mobile</label>
                <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" />
              </div>
              <EnrollmentFields batches={batches} level={classLevel} target={target} batch={batchName}
                setLevel={setClassLevel} setTarget={setTarget} setBatch={setBatchName} />
              <p className="text-[11px] text-slate-400">Default password: <strong className="font-mono-num">Student@123</strong></p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer">
                  Add Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImport && (
        <ImportStudentsModal onClose={() => setShowImport(false)} onImported={loadStudents} />
      )}

      {editingStudent && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-lg w-full p-5 sm:p-7 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">Edit Student Details</h2>
              <button
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Roll No</label>
                  <input value={editRollNo} onChange={(e) => setEditRollNo(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm font-mono-num" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Status</label>
                  <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="pill-input w-full px-4 py-2.5 text-xs font-semibold">
                    <option value="approved">Approved (On roster)</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name *</label>
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email *</label>
                <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Mobile</label>
                <input value={editMobile} onChange={(e) => setEditMobile(e.target.value)} className="pill-input w-full px-4 py-2.5 text-sm" />
              </div>
              <EnrollmentFields batches={batches} level={editClassLevel} target={editTarget} batch={editBatchName}
                original={editingStudent.batchName} setLevel={setEditClassLevel} setTarget={setEditTarget} setBatch={setEditBatchName} />
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Reset Password (optional)</label>
                <input type="text" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} placeholder="Leave blank to keep current" className="pill-input w-full px-4 py-2.5 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingStudent(null)} className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] disabled:opacity-50 text-white text-xs font-semibold shadow-md cursor-pointer">
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
