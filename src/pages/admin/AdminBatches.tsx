import { levels, tracks } from '../../components/EnrollmentFields';
import { usePages } from '../../components/Pagination';
import { RecordsTable } from '../../components/RecordsTable';
import React, { useEffect, useState } from 'react';
import { Plus, Users, Trash2, X, Check, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { notify } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export default function AdminBatches() {
  const [batches, setBatches] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [categories, setCategories] = useState<string[]>(tracks);
  const [classFilter, setClassFilter] = useState('');

  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<any>(null);
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchName, setBatchName] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [targetExam, setTargetExam] = useState('JEE Main');
  const [classLevel, setClassLevel] = useState('Class 12');
  const [description, setDescription] = useState('');

  // Map students modal
  const [mappingBatch, setMappingBatch] = useState<any>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [savingMap, setSavingMap] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([apiFetch('/admin/batches'), apiFetch('/admin/students')])
      .then(([bRes, sRes]) => {
        setBatches(bRes.batches || []);
        setAllStudents((sRes.students || []).filter((s: any) => s.approvalStatus === 'approved'));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    apiFetch('/admin/categories').then(res => setCategories(res.categories)).catch(err => notify.error(err.message));
  }, []);

  const openCreateModal = () => {
    setEditingBatch(null);
    setBatchName('');
    setBatchCode('');
    setTargetExam('JEE Main');
    setClassLevel('Class 12');
    setDescription('');
    setShowBatchModal(true);
  };

  const openEditModal = (batch: any) => {
    setEditingBatch(batch);
    setBatchName(batch.batchName || '');
    setBatchCode(batch.batchCode || '');
    setTargetExam(batch.targetExam || 'JEE Main');
    setClassLevel(batch.classLevel || 'Class 12');
    setDescription(batch.description || '');
    setShowBatchModal(true);
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBatch(true);
    try {
      const payload = { batchName, batchCode, targetExam, classLevel, description };
      if (editingBatch) {
        await apiFetch(`/admin/batches/${editingBatch._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiFetch('/admin/batches', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setShowBatchModal(false);
      setEditingBatch(null);
      setBatchName('');
      setBatchCode('');
      setDescription('');
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDeleteBatch = async (id: string) => {
    try {
      await apiFetch(`/admin/batches/${id}`, { method: 'DELETE' });
      notify.success('Batch deleted. Student accounts and exam history were kept.');
    } catch (err: any) { notify.error(err.message); }
    loadData();
  };

  const [studentSearch, setStudentSearch] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const compatible = allStudents.filter(st => mappingBatch && st.classLevel === mappingBatch.classLevel &&
    (!st.preparingFor?.length || st.preparingFor.includes(mappingBatch.targetExam)));
  const transfers = compatible.filter(st => selectedStudentIds.includes(st._id) &&
    st.batchName && st.batchName !== 'Unassigned' && st.batchName !== mappingBatch.batchName);
  const removed = allStudents.filter(st => mappingBatch && st.batchName === mappingBatch.batchName && !selectedStudentIds.includes(st._id));
  const needsReview = transfers.length + removed.length > 0;
  const matches = compatible.filter(st =>
    [st.name, st.email, st.rollNo, st.batchName].some(value => value?.toLowerCase().includes(studentSearch.trim().toLowerCase()))
  );
  const members = usePages(matches, 'students', [studentSearch, mappingBatch?._id]);

  const openMapStudents = (batch: any) => {
    setStudentSearch('');
    setConfirmed(false);
    setMappingBatch(batch);
    const currentlyMapped = allStudents
      .filter(s => s.batchName === batch.batchName && s.classLevel === batch.classLevel && (!s.preparingFor?.length || s.preparingFor.includes(batch.targetExam)))
      .map((s) => s._id);
    setSelectedStudentIds(currentlyMapped);
  };

  const toggleStudent = (id: string) => {
    setConfirmed(false);
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const saveStudentMapping = async () => {
    if (!mappingBatch) return;
    setSavingMap(true);
    try {
      await apiFetch(`/admin/batches/${mappingBatch._id}/map-students`, {
        method: 'POST',
        body: JSON.stringify({ studentIds: selectedStudentIds,
          previousIds: allStudents.filter(st => st.batchName === mappingBatch.batchName).map(st => st._id),
          transfers: transfers.map(st => ({ id: st._id, from: st.batchName })) })
      });
      notify.success('Student assignments updated');
      setMappingBatch(null);
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSavingMap(false);
    }
  };

  const filteredBatches = batches
    .filter(b => !examFilter || b.targetExam === examFilter)
    .filter((b) => !classFilter || b.classLevel === classFilter)
    .filter(
      (b) =>
        !search ||
        b.batchName.toLowerCase().includes(search.toLowerCase()) ||
        b.batchCode.toLowerCase().includes(search.toLowerCase())
    );

  const pager = usePages(filteredBatches, 'batches', [classFilter, examFilter, search]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
            Batches
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Create a batch for one class and target exam, then add students under Manage students.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by class" value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white/90 text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Classes</option>
            {levels.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select aria-label="Filter by target exam" value={examFilter} onChange={e => setExamFilter(e.target.value)}
            className="h-9 px-3 rounded-full border border-slate-200 bg-white text-xs font-semibold">
            <option value="">All target exams</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch..."
              className="h-9 pl-9 pr-4 rounded-full border border-slate-200/80 bg-white/90 text-xs text-[#0B1736] placeholder:text-slate-400 w-44 sm:w-52 focus:bg-white focus:outline-none transition"
            />
          </div>

          <button onClick={openCreateModal} className="btn-primary">
            <Plus className="w-4 h-4 text-[#E5B94E]" />
            Create Batch
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading batches...</div>
      ) : filteredBatches.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center text-xs text-slate-500">
          No batches found. Create your first batch to start organizing students.
        </div>
      ) : (
        <RecordsTable label="Batches" columns={['Batch','Class','Target exam','Students','Actions']} footer={pager.controls}>
          {pager.rows.map(b => (
            <tr key={b._id}>
              <td className="max-w-xs break-words">
                <div className="text-sm font-semibold text-[#0B1736]">{b.batchName}</div>
                <div className="mt-1 font-mono text-[11px]">{b.batchCode}</div>
                {b.description && <p className="mt-1">{b.description}</p>}
              </td>
              <td>{b.classLevel}</td>
              <td>{b.targetExam}</td>
              <td><span className="inline-flex items-center gap-2"><Users size={14}/>{b.studentCount ?? 0}</span></td>
              <td><div className="flex items-center justify-end gap-2">
                <button className="btn-sm bg-[#0B1736] text-white whitespace-nowrap" onClick={() => openMapStudents(b)}>Manage students</button>
                <button className="btn-icon" title="Edit batch" onClick={() => openEditModal(b)}><Pencil size={15}/></button>
                <button className="btn-icon hover:text-rose-600" title="Delete batch" onClick={() => setDeleteTarget(b)}><Trash2 size={15}/></button>
              </div></td>
            </tr>
          ))}
        </RecordsTable>
      )}

      {/* Create / Edit Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-md w-full p-7">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">
                {editingBatch ? 'Edit Batch' : 'Create New Batch'}
              </h2>
              <button
                onClick={() => setShowBatchModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBatch} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Batch Name *</label>
                <input
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. XII JEE-C"
                  className="pill-input w-full px-4 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Batch Code</label>
                  <input
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                    placeholder="Auto if empty"
                    className="pill-input w-full px-4 py-2.5 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Target Exam</label>
                  <select
                    aria-label="Target exam" value={targetExam}
                    onChange={(e) => setTargetExam(e.target.value)}
                    className="pill-input w-full px-4 py-2.5 text-xs font-semibold"
                  >
                    {categories.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Class</label>
                <select
                  aria-label="Class" value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="pill-input w-full px-4 py-2.5 text-xs font-semibold"
                >
                  {levels.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                  className="pill-input w-full px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBatch}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer disabled:opacity-60"
                >
                  {savingBatch ? 'Saving...' : editingBatch ? 'Save Changes' : 'Create Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Map Students Modal */}
      {mappingBatch && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">
                  Manage students ? {mappingBatch.batchName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {mappingBatch.classLevel} ? {mappingBatch.targetExam} ? {selectedStudentIds.length} selected
                </p>
              </div>
              <button
                onClick={() => setMappingBatch(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">Only approved students in this class with a matching or unset target exam are listed. A student can belong to one batch at a time.</p>
            <input type="search" aria-label="Search students" placeholder="Search name, roll number, email or batch"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" value={studentSearch}
              onChange={e => setStudentSearch(e.target.value)} />
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 rounded-2xl bg-[#F8FAFD] border border-slate-200/70">
              {members.rows.map((st) => {
                const checked = selectedStudentIds.includes(st._id);
                return (
                  <label
                    key={st._id}
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer transition ${
                      checked ? 'bg-[#EEF3FA]' : 'hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(st._id)}
                        className="rounded text-[#0B1736]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[#0B1736]">{st.name}</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          {st.rollNo} · {st.email}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-slate-600 shadow-2xs">
                      {st.batchName || 'Unassigned'}
                    </span>
                  </label>
                );
              })}
              {matches.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">No matching approved students.</div>
              )}
            </div>
            {members.controls}
            {needsReview && <div className="space-y-2 rounded-xl bg-amber-50 p-4 text-xs text-amber-950">
              <strong>Review assignment changes</strong>
              <div className="max-h-28 overflow-y-auto space-y-1">
                {transfers.map(st => <p key={st._id}>{st.name} ({st.rollNo}) ? {st.batchName} ? {mappingBatch.batchName}</p>)}
                {removed.map(st => <p key={st._id}>{st.name} ({st.rollNo}) ? {mappingBatch.batchName} ? Unassigned</p>)}
              </div>
              <label className="flex gap-2 items-center font-semibold">
                <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>
                Confirm changes to upcoming exam access
              </label>
            </div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMappingBatch(null)}
                className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveStudentMapping}
                disabled={savingMap || (needsReview && !confirmed)}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Check className="w-4 h-4 text-[#E5B94E]" />
                {savingMap ? 'Saving...' : 'Save assignments'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete Batch "${deleteTarget?.batchName}"?`}
        description={'Students will become unassigned and keep their results. Batches linked to drafts or exams awaiting completion or publication cannot be deleted.'}
        confirmLabel="Delete Batch"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget._id;
          setDeleteTarget(null);
          await handleDeleteBatch(id);
        }}
      />
    </div>
  );
}
