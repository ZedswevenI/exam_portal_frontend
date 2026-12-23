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
  const [batchName, setBatchName] = useState('');

  const loadStudents = () => {
    Promise.all([apiFetch('/admin/students'), apiFetch('/admin/batches')])
      .then(([sRes, bRes]) => {
        setStudents(sRes.students || []);
        setBatches(bRes.batches || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/students', {
        method: 'POST',
        body: JSON.stringify({ name, email, mobile, classLevel, batchName })
      });
      setShowAdd(false);
      setName('');
      setEmail('');
      setMobile('');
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
    setEditClassLevel(st.classLevel || '');
    setEditBatchName(st.batchName || '');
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
          batchName: editBatchName,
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

  const handleDecision = async (id: string, action: 'approve' | 'reject') => {
    await apiFetch(`/admin/students/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) });
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    loadStudents();
  };

  const handleBulkDecision = async (action: 'approve' | 'reject') => {
    for (const id of selectedIds) {
      await apiFetch(`/admin/students/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) });
    }
    setSelectedIds([]);
    loadStudents();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pendingCount = students.filter((s) => s.approvalStatus === 'pending').length;
  const visible = (tab === 'pending' ? students.filter((s) => s.approvalStatus === 'pending') : students)
    .filter((s) => !batchFilter || s.batchName === batchFilter)
    .filter((s) => !classFilter || s.classLevel === classFilter)
    .filter(
      (s) =>
        !search ||
        s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase()) ||
        s.rollNo?.toLowerCase().includes(search.toLowerCase())
    );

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
          <button onClick={() => setShowAdd(true)} className="btn-primary">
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
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b._id} value={b.batchName}>{b.batchName}</option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Classes</option>
            {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll no..."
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
                onClick={() => handleBulkDecision('reject')}
                className="px-3.5 py-1.5 rounded-full bg-white font-semibold text-slate-700 cursor-pointer"
              >
                Reject
              </button>
              <button
                onClick={() => handleBulkDecision('approve')}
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
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200/70 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  {tab === 'pending' && <th className="pb-3 w-8" />}
                  <th className="pb-3">Student</th>
                  <th className="pb-3">Class &amp; Exam</th>
                  <th className="pb-3">Batch</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 text-xs sm:text-sm">
                {visible.map((st) => (
                  <tr key={st._id} className="hover:bg-[#EEF3FA]/45 transition">
                    {tab === 'pending' && (
                      <td className="py-3.5 pr-2">
                        <input
                          type="checkbox"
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
                          <div className="font-semibold text-[#0B1736]">{st.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {st.mobile || (st.email && !st.email.endsWith('@student.local') ? st.email : st.rollNo)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 text-xs text-slate-600">
                      {st.classLevel} · {(st.preparingFor || []).join(', ') || 'General'}
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                        {st.batchName || 'Unassigned'}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {st.approvalStatus === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleDecision(st._id, 'reject')}
                              className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleDecision(st._id, 'approve')}
                              className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 font-mono-num">{st.rollNo}</span>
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
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-md w-full p-7">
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Class</label>
                  <select value={classLevel} onChange={(e) => setClassLevel(e.target.value)} className="pill-input w-full px-4 py-2.5 text-xs font-semibold">
                    {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Assign Batch</label>
                  <select value={batchName} onChange={(e) => setBatchName(e.target.value)} className="pill-input w-full px-4 py-2.5 text-xs font-semibold">
                    <option value="">No batch</option>
                    {batches.map((b) => (
                      <option key={b.batchName} value={b.batchName}>{b.batchName}</option>
                    ))}
                  </select>
                </div>
              </div>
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
          <div className="glass-modal rounded-[28px] max-w-md w-full p-7">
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Class - Sec</label>
                  <input value={editClassLevel} onChange={(e) => setEditClassLevel(e.target.value)} placeholder="e.g. VIII - D" className="pill-input w-full px-4 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Batch</label>
                  <input value={editBatchName} onChange={(e) => setEditBatchName(e.target.value)} placeholder="e.g. XII JEE-A" className="pill-input w-full px-4 py-2.5 text-sm" />
                </div>
              </div>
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
