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
    await apiFetch(`/admin/batches/${id}`, { method: 'DELETE' });
    notify.success('Batch deleted');
    loadData();
  };

  const openMapStudents = (batch: any) => {
    setMappingBatch(batch);
    const currentlyMapped = allStudents
      .filter((s) => s.batchName === batch.batchName)
      .map((s) => s._id);
    setSelectedStudentIds(currentlyMapped);
  };

  const toggleStudent = (id: string) => {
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
        body: JSON.stringify({ studentIds: selectedStudentIds })
      });
      setMappingBatch(null);
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSavingMap(false);
    }
  };

  const filteredBatches = batches
    .filter((b) => !classFilter || b.classLevel === classFilter)
    .filter(
      (b) =>
        !search ||
        b.batchName.toLowerCase().includes(search.toLowerCase()) ||
        b.batchCode.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
            Batches
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Organize student cohorts and assign them to scheduled examinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white/90 text-xs font-semibold text-[#0B1736] focus:outline-none"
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBatches.map((b) => (
            <div
              key={b._id}
              className="glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:bg-white/95 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                    {b.targetExam} · {b.classLevel}
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-slate-400">
                    {b.batchCode}
                  </span>
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-[#0B1736]">{b.batchName}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {b.description || 'Active preparation cohort'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200/60 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0B1736] inline-flex items-center gap-1.5">
                  <span className="w-7 h-7 rounded-full bg-[#EEF3FA] flex items-center justify-center">
                    <Users className="w-3.5 h-3.5 text-[#0B1736]" />
                  </span>
                  <span className="font-mono-num">{b.studentCount || 0}</span>
                  <span className="text-slate-500 font-normal">students</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openMapStudents(b)}
                    className="btn-sm bg-[#0B1736] hover:bg-[#152A62] text-white"
                  >
                    Map
                  </button>
                  <button
                    onClick={() => openEditModal(b)}
                    className="btn-icon"
                    title="Edit batch"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(b)}
                    className="btn-icon hover:bg-rose-50 hover:text-rose-600"
                    title="Delete batch"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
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
                    value={targetExam}
                    onChange={(e) => setTargetExam(e.target.value)}
                    className="pill-input w-full px-4 py-2.5 text-xs font-semibold"
                  >
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="NEET">NEET</option>
                    <option value="Foundation">Foundation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Class</label>
                <select
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="pill-input w-full px-4 py-2.5 text-xs font-semibold"
                >
                  {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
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
          <div className="glass-modal rounded-[28px] max-w-xl w-full p-7 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">
                  Map Students to {mappingBatch.batchName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedStudentIds.length} student(s) selected
                </p>
              </div>
              <button
                onClick={() => setMappingBatch(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 rounded-2xl bg-[#F8FAFD] border border-slate-200/70">
              {allStudents.map((st) => {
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
              {allStudents.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">No approved students available.</div>
              )}
            </div>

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
                disabled={savingMap}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Check className="w-4 h-4 text-[#E5B94E]" />
                {savingMap ? 'Saving...' : 'Save Mapping'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete Batch "${deleteTarget?.batchName}"?`}
        description="Students in this batch will remain in your roster, but the batch grouping will be removed."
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
