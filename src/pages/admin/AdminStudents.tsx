import React, { useEffect, useState } from 'react';
import { Check, Download, Plus, Upload, X, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../lib/api';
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
  const [batchName, setBatchName] = useState('XII JEE-A');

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
      alert(err.message);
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
      alert(err.message || 'Failed to update student');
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
      {/* Header (PDF Page 7) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Students & approvals</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {pendingCount} sign-ups waiting · {students.length} total students
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const csv = [
                ['Name', 'Email', 'Roll No', 'Batch', 'Status'],
                ...students.map((s) => [s.name, s.email, s.rollNo, s.batchName, s.approvalStatus])
              ].map((r) => r.join(',')).join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'competeedu-roster.csv';
              a.click();
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download roster
          </button>
          <button
            onClick={() => setShowImport(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Students
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Student
          </button>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-6">
          <button
            onClick={() => setTab('pending')}
            className={`pb-2 text-sm font-semibold border-b-2 cursor-pointer ${
              tab === 'pending' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'
            }`}
          >
            Pending sign-ups · {pendingCount}
          </button>
          <button
            onClick={() => setTab('all')}
            className={`pb-2 text-sm font-semibold border-b-2 cursor-pointer ${
              tab === 'all' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500'
            }`}
          >
            Roster · {students.length}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b._id} value={b.batchName}>{b.batchName}</option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
          >
            <option value="">All Classes</option>
            {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll no..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-48 bg-white focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Full-Width Students & Approvals Table (Seats removed) */}
      <div className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm">
          {selectedIds.length > 0 && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-900">{selectedIds.length} selected</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkDecision('reject')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleBulkDecision('approve')}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
                >
                  Approve {selectedIds.length}
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading students...</div>
          ) : visible.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No pending sign-ups. Switch to Roster to view all students.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-semibold">
                    {tab === 'pending' && <th className="pb-2.5 w-8" />}
                    <th className="pb-2.5">Student</th>
                    <th className="pb-2.5">Class &amp; exam</th>
                    <th className="pb-2.5">Batch</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {visible.map((st) => (
                    <tr key={st._id}>
                      {tab === 'pending' && (
                        <td className="py-3 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(st._id)}
                            onChange={() => toggleSelect(st._id)}
                          />
                        </td>
                      )}
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{st.name}</div>
                        <div className="text-[11px] text-slate-400">{st.mobile || st.email}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">
                        {st.classLevel} · {(st.preparingFor || []).join(', ')}
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-slate-700">{st.batchName}</td>
                      <td className="py-3 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            st.approvalStatus === 'approved'
                              ? 'bg-blue-50 text-blue-700'
                              : st.approvalStatus === 'pending'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {st.approvalStatus === 'approved' ? 'On roster' : st.approvalStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {st.approvalStatus === 'pending' ? (
                            <>
                              <button
                                onClick={() => handleDecision(st._id, 'reject')}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 text-xs font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                onClick={() => handleDecision(st._id, 'approve')}
                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 font-mono">{st.rollNo}</span>
                          )}
                          <button
                            onClick={() => openEditModal(st)}
                            title="Edit student"
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" /> Edit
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
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Add New Student</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile</label>
                <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class</label>
                  <select value={classLevel} onChange={(e) => setClassLevel(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Batch</label>
                  <select value={batchName} onChange={(e) => setBatchName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="">No batch</option>
                    {batches.map((b) => (
                      <option key={b.batchName} value={b.batchName}>{b.batchName}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">Default password: <strong>Student@123</strong></p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">Add Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImport && (
        <ImportStudentsModal onClose={() => setShowImport(false)} onImported={loadStudents} />
      )}

      {editingStudent && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Edit Student Details</h2>
              <button onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Roll No</label>
                  <input
                    value={editRollNo}
                    onChange={(e) => setEditRollNo(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="approved">Approved (On roster)</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile</label>
                <input
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class - Sec</label>
                  <input
                    value={editClassLevel}
                    onChange={(e) => setEditClassLevel(e.target.value)}
                    placeholder="e.g. VIII - D"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Batch</label>
                  <input
                    value={editBatchName}
                    onChange={(e) => setEditBatchName(e.target.value)}
                    placeholder="e.g. XII JEE-A"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Password (optional)</label>
                <input
                  type="text"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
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
