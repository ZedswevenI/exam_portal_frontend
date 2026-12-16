import React, { useEffect, useState } from 'react';
import { Plus, Users, Trash2, X, Check, Search, Pencil } from 'lucide-react';
import { apiFetch } from '../../lib/api';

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
      alert(err.message);
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDeleteBatch = async (id: string) => {
    if (!confirm('Delete this batch?')) return;
    await apiFetch(`/admin/batches/${id}`, { method: 'DELETE' });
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
      alert(err.message);
    } finally {
      setSavingMap(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Batches</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create batches and map students into them. Select batches when scheduling exams.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Batch
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-end gap-2 bg-white border border-indigo-100 rounded-2xl p-3.5 shadow-xs">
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
              placeholder="Search batch..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-44 focus:outline-none focus:border-indigo-600"
            />
          </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading batches...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches
            .filter((b) => !classFilter || b.classLevel === classFilter)
            .filter(
              (b) =>
                !search ||
                b.batchName.toLowerCase().includes(search.toLowerCase()) ||
                b.batchCode.toLowerCase().includes(search.toLowerCase())
            )
            .map((b) => {
            const strip =
              b.targetExam === 'NEET'
                ? 'from-emerald-500 to-teal-500'
                : b.targetExam === 'JEE Advanced'
                ? 'from-violet-500 to-purple-600'
                : 'from-blue-500 to-indigo-600';
            return (
              <div key={b._id} className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4 relative overflow-hidden hover:shadow-md transition">
                <div className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${strip}`} />
                <div className="pt-1">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {b.targetExam} · {b.classLevel}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{b.batchCode}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{b.batchName}</h3>
                  <p className="text-xs text-slate-500 mt-1">{b.description || 'Active preparation batch'}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-600" />
                    {b.studentCount || 0} mapped student(s)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openMapStudents(b)}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Map Students
                    </button>
                    <button
                      onClick={() => openEditModal(b)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 cursor-pointer"
                      title="Edit batch"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteBatch(b._id)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete batch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingBatch ? 'Edit Batch' : 'Create New Batch'}
              </h2>
              <button onClick={() => setShowBatchModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBatch} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Name *</label>
                <input
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. XII JEE-C"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Code</label>
                  <input
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                    placeholder="Auto if empty"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Exam</label>
                  <select value={targetExam} onChange={(e) => setTargetExam(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="NEET">NEET</option>
                    <option value="Foundation">Foundation</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Class</label>
                <select value={classLevel} onChange={(e) => setClassLevel(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBatchModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancel</button>
                <button type="submit" disabled={savingBatch} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer disabled:opacity-60">
                  {savingBatch ? 'Saving...' : editingBatch ? 'Save Changes' : 'Create Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Map Students Modal */}
      {mappingBatch && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Map Students to {mappingBatch.batchName}</h2>
                <p className="text-xs text-slate-500">Select students who belong to this batch ({selectedStudentIds.length} selected)</p>
              </div>
              <button onClick={() => setMappingBatch(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {allStudents.map((st) => {
                const checked = selectedStudentIds.includes(st._id);
                return (
                  <label
                    key={st._id}
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-slate-50 ${
                      checked ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(st._id)}
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{st.name}</div>
                        <div className="text-xs text-slate-400">{st.rollNo} · {st.email}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      Current: {st.batchName || 'Unassigned'}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMappingBatch(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
                Cancel
              </button>
              <button
                onClick={saveStudentMapping}
                disabled={savingMap}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {savingMap ? 'Saving...' : 'Save Batch Mapping'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
