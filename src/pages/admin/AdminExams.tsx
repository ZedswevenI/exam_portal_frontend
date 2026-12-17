import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, Send, Pause, Play, Award, Trash2, Copy, X, BookPlus, Activity, Search, Upload, Pencil } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';
import { MathText } from '../../components/MathText';
import { QuestionCreatorModal, QUESTION_TYPE_OPTIONS } from '../../components/QuestionCreatorModal';
import { ImportQuestionsModal } from '../../components/ImportQuestionsModal';
import { LiveMonitorModal } from '../../components/LiveMonitorModal';
import { SubjectSelect } from '../../components/SubjectSelect';

interface SectionDraft {
  sectionId: string;
  sectionName: string;
  subject: 'Physics' | 'Chemistry' | 'Mathematics' | 'Biology';
  questionType: string;
  positiveMarks: number;
  negativeMarks: number;
  numberOfQuestions: number;
}

export default function AdminExams() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(searchParams.get('create') === '1');
  const [editingExam, setEditingExam] = useState<any>(null);
  const [savingExam, setSavingExam] = useState(false);

  // Create form (matching all academy_frontend options)
  const [examName, setExamName] = useState('');
  const [examCode, setExamCode] = useState('');
  const [password, setPassword] = useState('');
  const [examCategory, setExamCategory] = useState('');
  const [calculatorType, setCalculatorType] = useState('none');
  const [classNo, setClassNo] = useState(12);
  const [durationMinutes, setDurationMinutes] = useState(180);
  const [scheduledStart, setScheduledStart] = useState('');
  const [scheduledEnd, setScheduledEnd] = useState('');
  const [autoPublishAt, setAutoPublishAt] = useState('');
  const [targetBatches, setTargetBatches] = useState<string[]>(['XII JEE-A']);
  const [description, setDescription] = useState('');
  const [sections, setSections] = useState<SectionDraft[]>([
    { sectionId: 'PHY-A', sectionName: 'Physics · Section A', subject: 'Physics', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 },
    { sectionId: 'CHE-A', sectionName: 'Chemistry · Section A', subject: 'Chemistry', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 },
    { sectionId: 'MAT-A', sectionName: 'Mathematics · Section A', subject: 'Mathematics', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 }
  ]);

  // Manage questions modal
  const [activeExam, setActiveExam] = useState<any>(null);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [bankSearch, setBankSearch] = useState('');
  const [bankSubject, setBankSubject] = useState('');
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);
  const [showQuestionCreator, setShowQuestionCreator] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any>(null);
  const [showImportQuestions, setShowImportQuestions] = useState(false);
  const [leaderboard, setLeaderboard] = useState<any>(null);
  const [monitorExam, setMonitorExam] = useState<any>(null);
  const [availableBatches, setAvailableBatches] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics', 'Biology']);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const loadExams = () => {
    Promise.all([apiFetch('/admin/exams'), apiFetch('/admin/batches'), apiFetch('/admin/categories'), apiFetch('/admin/subjects')])
      .then(([exRes, bRes, catRes, subRes]) => {
        setExams(exRes.exams || []);
        setAvailableBatches(bRes.batches || []);
        const cats = catRes.categories || [];
        setCategories(cats);
        setExamCategory((prev) => prev || cats[0] || '');
        if (subRes.subjects?.length) setSubjects(subRes.subjects);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setCreatingCategory(true);
    try {
      await apiFetch('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed })
      });
      setCategories((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
      setExamCategory(trimmed);
      setNewCategoryName('');
      setShowNewCategory(false);
    } catch (err: any) {
      alert(err.message || 'Failed to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const addSectionRow = () => {
    setSections((prev) => [
      ...prev,
      {
        sectionId: `SEC-${prev.length + 1}`,
        sectionName: `Section ${prev.length + 1}`,
        subject: 'Physics',
        questionType: 'mcq_single',
        positiveMarks: 4,
        negativeMarks: 1,
        numberOfQuestions: 10
      }
    ]);
  };

  const removeSectionRow = (idx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== idx));
  };

  const toLocalDateTimeInput = (val?: string) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openCreateModal = () => {
    setEditingExam(null);
    setExamName('');
    setExamCode('');
    setPassword('');
    setExamCategory(categories[0] || '');
    setCalculatorType('none');
    setClassNo(12);
    setDurationMinutes(180);
    setScheduledStart('');
    setScheduledEnd('');
    setAutoPublishAt('');
    setTargetBatches(availableBatches.length ? [availableBatches[0].batchName] : ['XII JEE-A']);
    setDescription('');
    setSections([
      { sectionId: 'PHY-A', sectionName: 'Physics · Section A', subject: 'Physics', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 },
      { sectionId: 'CHE-A', sectionName: 'Chemistry · Section A', subject: 'Chemistry', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 },
      { sectionId: 'MAT-A', sectionName: 'Mathematics · Section A', subject: 'Mathematics', questionType: 'mcq_single', positiveMarks: 4, negativeMarks: 1, numberOfQuestions: 20 }
    ]);
    setShowCreate(true);
  };

  const openEditModal = (ex: any) => {
    setEditingExam(ex);
    setExamName(ex.examName || '');
    setExamCode(ex.examCode || '');
    setPassword(ex.password || '');
    setExamCategory(ex.examCategory || '');
    setCalculatorType(ex.calculatorType || 'none');
    setClassNo(ex.classNo || 12);
    setDurationMinutes(ex.durationMinutes || 180);
    setScheduledStart(toLocalDateTimeInput(ex.scheduledStart));
    setScheduledEnd(toLocalDateTimeInput(ex.scheduledEnd));
    setAutoPublishAt(toLocalDateTimeInput(ex.autoPublishAt));
    setTargetBatches(Array.isArray(ex.targetBatches) ? ex.targetBatches : []);
    setDescription(ex.description || '');
    setSections(
      Array.isArray(ex.sections) && ex.sections.length
        ? ex.sections.map((s: any) => ({
            sectionId: s.sectionId || 'SEC-A',
            sectionName: s.sectionName || s.subject || 'Section A',
            subject: s.subject || 'Physics',
            questionType: s.questionType || 'mcq_single',
            positiveMarks: s.positiveMarks ?? 4,
            negativeMarks: s.negativeMarks ?? 1,
            numberOfQuestions: s.numberOfQuestions ?? 20
          }))
        : []
    );
    setShowCreate(true);
  };

  const toIsoFromLocalInput = (val?: string) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExam(true);
    try {
      const payload = {
        examName,
        examCode: examCode || undefined,
        password: password || undefined,
        examCategory,
        testType: editingExam?.testType || 'practice',
        medium: editingExam?.medium || 'en',
        calculatorType,
        classNo,
        durationMinutes,
        scheduledStart: toIsoFromLocalInput(scheduledStart),
        scheduledEnd: toIsoFromLocalInput(scheduledEnd),
        autoPublishAt: toIsoFromLocalInput(autoPublishAt),
        targetBatches,
        description,
        sections
      };

      if (editingExam) {
        await apiFetch(`/admin/exams/${editingExam._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiFetch('/admin/exams', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      setShowCreate(false);
      setEditingExam(null);
      setSearchParams({});
      setExamName('');
      setExamCode('');
      setPassword('');
      setDescription('');
      loadExams();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingExam(false);
    }
  };

  const handleAction = async (id: string, action: 'publish' | 'pause' | 'resume' | 'end' | 'publish-result') => {
    try {
      const res = await apiFetch(`/admin/exams/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ goLiveNow: true })
      });
      if (res.message) alert(res.message);
      loadExams();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDuplicate = async (id: string) => {
    await apiFetch(`/admin/exams/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({ withQuestions: true })
    });
    loadExams();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this exam and all its attempts?')) return;
    await apiFetch(`/admin/exams/${id}`, { method: 'DELETE' });
    loadExams();
  };

  const openManageQuestions = async (exam: any) => {
    setActiveExam(exam);
    setSelectedBankIds([]);
    const [exRes, bankRes] = await Promise.all([
      apiFetch(`/admin/exams/${exam._id}`),
      apiFetch('/admin/questions?bankOnly=true')
    ]);
    const currentQs = exRes.questions || [];
    const existingTexts = new Set(currentQs.map((q: any) => String(q.questionText || '').trim()));
    setExamQuestions(currentQs);
    setBankQuestions(
      (bankRes.questions || []).filter(
        (q: any) => q.examId !== exam._id && !existingTexts.has(String(q.questionText || '').trim())
      )
    );
  };

  const handleAssignFromBank = async (qId: string) => {
    if (!activeExam) return;
    await apiFetch(`/admin/exams/${activeExam._id}/assign-questions`, {
      method: 'POST',
      body: JSON.stringify({ questionIds: [qId] })
    });
    openManageQuestions(activeExam);
    loadExams();
  };

  const handleAssignSelectedFromBank = async () => {
    if (!activeExam || !selectedBankIds.length) return;
    await apiFetch(`/admin/exams/${activeExam._id}/assign-questions`, {
      method: 'POST',
      body: JSON.stringify({ questionIds: selectedBankIds })
    });
    setSelectedBankIds([]);
    openManageQuestions(activeExam);
    loadExams();
  };

  const openLeaderboard = async (exam: any) => {
    const res = await apiFetch(`/admin/exams/${exam._id}/results`);
    setLeaderboard(res);
  };

  const toggleBatch = (b: string) => {
    setTargetBatches((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const typeLabel = (val: string) => QUESTION_TYPE_OPTIONS.find((t) => t.value === val)?.label || val;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tests & Schedule</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create exams with full sections, calculator & passcode rules, publish live, pause/resume, and publish results.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Exam
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-indigo-100 rounded-2xl p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: '', label: 'All' },
            { key: 'live', label: 'Live' },
            { key: 'published', label: 'Scheduled' },
            { key: 'paused', label: 'Paused' },
            { key: 'draft', label: 'Draft' },
            { key: 'result_published', label: 'Result Published' }
          ].map((st) => (
            <button
              key={st.key || 'all'}
              onClick={() => setStatusFilter(st.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                statusFilter === st.key
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exam or code..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-48 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading exams...</div>
      ) : (
        <div className="space-y-4">
          {exams
            .filter((ex) => !statusFilter || ex.status === statusFilter)
            .filter((ex) => !categoryFilter || ex.examCategory === categoryFilter)
            .filter(
              (ex) =>
                !search ||
                ex.examName?.toLowerCase().includes(search.toLowerCase()) ||
                ex.examCode?.toLowerCase().includes(search.toLowerCase())
            )
            .map((ex) => (
            <div
              key={ex._id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    {ex.examCategory} · {ex.examCode}
                  </span>
                  <StatusBadge status={ex.status} />
                  {ex.calculatorType && ex.calculatorType !== 'none' && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      Calc: {ex.calculatorType}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">Batches: {(ex.targetBatches || []).join(', ')}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{ex.examName}</h3>
                <p className="text-xs text-slate-500">
                  {ex.linkedQuestionCount || ex.totalQuestions} Questions · {ex.totalMarks} Marks · {ex.durationMinutes} mins ·{' '}
                  {ex.attemptCount || 0} student attempts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openManageQuestions(ex)}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookPlus className="w-3.5 h-3.5 text-blue-600" />
                  Questions ({ex.linkedQuestionCount || 0})
                </button>

                {ex.status === 'draft' && (
                  <button
                    onClick={() => handleAction(ex._id, 'publish')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Publish Live
                  </button>
                )}

                {(ex.status === 'live' || ex.status === 'published') && (
                  <button
                    onClick={() => handleAction(ex._id, 'pause')}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" /> Pause Exam
                  </button>
                )}

                {ex.status === 'paused' && (
                  <button
                    onClick={() => handleAction(ex._id, 'resume')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Resume Exam
                  </button>
                )}

                {['live', 'paused', 'ended'].includes(ex.status) && (
                  <button
                    onClick={() => handleAction(ex._id, 'publish-result')}
                    className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" /> Publish Results
                  </button>
                )}

                <button
                  onClick={() => openLeaderboard(ex)}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Results
                </button>

                <button
                  onClick={() => setMonitorExam(ex)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    ex.status === 'live' || ex.status === 'paused'
                      ? 'bg-slate-900 hover:bg-slate-800 text-white'
                      : 'border border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Activity className={`w-3.5 h-3.5 ${ex.status === 'live' || ex.status === 'paused' ? 'text-emerald-400' : 'text-blue-600'}`} />
                  {ex.status === 'live' || ex.status === 'paused' ? 'Live Monitor' : 'History & Logs'}
                </button>

                <button
                  onClick={() => openEditModal(ex)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 cursor-pointer"
                  title="Edit exam"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDuplicate(ex._id)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 cursor-pointer"
                  title="Duplicate exam"
                >
                  <Copy className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDelete(ex._id)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete exam"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Exam Modal (All Academy Frontend Options) */}
      {showCreate && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingExam ? 'Edit Examination' : 'Create New Examination'}
                </h2>
                <p className="text-xs text-slate-500">Configure pattern, schedule, passcode, calculator & sections</p>
              </div>
              <button onClick={() => { setShowCreate(false); setEditingExam(null); }} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Name *</label>
                  <input
                    type="text"
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. JEE Main Full Test 06"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Exam Code</label>
                  <input
                    type="text"
                    value={examCode}
                    onChange={(e) => setExamCode(e.target.value)}
                    placeholder="Auto if empty"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">Category</label>
                    <button
                      type="button"
                      onClick={() => setShowNewCategory((prev) => !prev)}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {showNewCategory ? 'Cancel' : '+ New'}
                    </button>
                  </div>
                  {showNewCategory ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateCategory();
                          }
                        }}
                        placeholder="e.g. BITSAT"
                        className="w-full px-2.5 py-2 rounded-xl border border-blue-300 text-xs focus:outline-none focus:border-blue-600"
                        autoFocus
                      />
                      <button
                        type="button"
                        disabled={creatingCategory || !newCategoryName.trim()}
                        onClick={handleCreateCategory}
                        className="px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        {creatingCategory ? '...' : 'Add'}
                      </button>
                    </div>
                  ) : (
                    <select
                      value={examCategory}
                      onChange={(e) => {
                        if (e.target.value === '__create__') {
                          setShowNewCategory(true);
                        } else {
                          setExamCategory(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      <option value="">Select Category</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                      <option value="__create__">+ Create New Category...</option>
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class</label>
                  <select value={classNo} onChange={(e) => setClassNo(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                      <option key={c} value={c}>Class {c}</option>
                    ))}
                    <option value={13}>12th Pass</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (mins)</label>
                  <input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Calculator</label>
                  <select value={calculatorType} onChange={(e) => setCalculatorType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option value="none">None</option>
                    <option value="normal">Normal</option>
                    <option value="scientific">Scientific</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Passcode (optional, 6-10 chars)</label>
                  <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank for open access" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start Window</label>
                  <input type="datetime-local" value={scheduledStart} onChange={(e) => setScheduledStart(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End Window</label>
                  <input type="datetime-local" value={scheduledEnd} onChange={(e) => setScheduledEnd(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Auto-Publish Result At</label>
                  <input type="datetime-local" value={autoPublishAt} onChange={(e) => setAutoPublishAt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>

              {/* Dynamic Sections Builder */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Exam Sections</span>
                  <button type="button" onClick={addSectionRow} className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
                    + Add Section
                  </button>
                </div>
                {sections.map((sec, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={sec.sectionName}
                      onChange={(e) =>
                        setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, sectionName: e.target.value } : s)))
                      }
                      placeholder="Section name"
                      className="col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <div className="col-span-3">
                      <SubjectSelect
                        value={sec.subject}
                        onChange={(val) => {
                          setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, subject: val as any } : s)));
                          setSubjects((prev) => (prev.includes(val) ? prev : [...prev, val]));
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <select
                      value={sec.questionType}
                      onChange={(e) =>
                        setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, questionType: e.target.value } : s)))
                      }
                      className="col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {QUESTION_TYPE_OPTIONS.map((qt) => (
                        <option key={qt.value} value={qt.value}>{qt.label}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={sec.numberOfQuestions}
                      onChange={(e) =>
                        setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, numberOfQuestions: Number(e.target.value) } : s)))
                      }
                      className="col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-center"
                      title="Planned Qs"
                    />
                    <button
                      type="button"
                      onClick={() => removeSectionRow(idx)}
                      className="col-span-1 text-slate-400 hover:text-rose-600 flex justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Batches (who will write this exam)
                </label>
                <div className="flex flex-wrap gap-2">
                  {(availableBatches.length
                    ? availableBatches.map((b) => b.batchName)
                    : ['XII JEE-A', 'XII JEE-B', 'XII NEET', 'XI JEE', 'XI NEET']
                  ).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => toggleBatch(b)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        targetBatches.includes(b)
                          ? 'bg-blue-50 border-blue-600 text-blue-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => { setShowCreate(false); setEditingExam(null); }} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={savingExam} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60">
                  {savingExam ? 'Saving...' : editingExam ? 'Save Changes' : 'Create Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Exam Questions Modal */}
      {activeExam && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{activeExam.examName} · Questions</h2>
                <p className="text-xs text-slate-500">{examQuestions.length} questions currently in this paper</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowImportQuestions(true)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import Questions
                </button>
                <button
                  onClick={() => {
                    setEditingQuestion(null);
                    setShowQuestionCreator(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  + Add New Question (All 8 Types)
                </button>
                <button onClick={() => setActiveExam(null)} className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Current Questions List */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Current Paper Questions</h3>
              {examQuestions.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                  No questions added yet. Click "+ Add New Question" or pick from the Question Bank below.
                </p>
              ) : (
                <div className="space-y-2">
                  {examQuestions.map((q, i) => (
                    <div key={q._id} className="p-3 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-blue-600 mr-2">Q{i + 1} [{q.subject} · {typeLabel(q.questionType)}]</span>
                        <MathText text={q.questionText} />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          Key: {q.correctAnswer} (+{q.positiveMarks}/-{q.negativeMarks})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(q);
                            setShowQuestionCreator(true);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 cursor-pointer"
                          title="Edit question"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('Delete this question from the exam?')) return;
                            try {
                              await apiFetch(`/admin/questions/${q._id}`, { method: 'DELETE' });
                              openManageQuestions(activeExam);
                              loadExams();
                            } catch (err: any) {
                              alert(err.message || 'Failed to delete question');
                            }
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pick from Question Bank */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pick from Question Bank</h3>
                  <p className="text-[11px] text-slate-500">Select one or multiple questions from your bank to add to this exam</p>
                </div>
                {selectedBankIds.length > 0 && (
                  <button
                    onClick={handleAssignSelectedFromBank}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Add Selected ({selectedBankIds.length})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                {['', ...subjects].map((s) => (
                  <button
                    key={s || 'all'}
                    type="button"
                    onClick={() => setBankSubject(s)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                      bankSubject === s
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {s || 'All Subjects'}
                  </button>
                ))}
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(e) => setBankSearch(e.target.value)}
                    placeholder="Search bank questions or topics..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {bankQuestions.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                  All Question Bank items are already in this exam, or the bank is empty.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {bankQuestions
                    .filter((bq) => !bankSubject || bq.subject === bankSubject)
                    .filter(
                      (bq) =>
                        !bankSearch ||
                        bq.questionText?.toLowerCase().includes(bankSearch.toLowerCase()) ||
                        bq.topic?.toLowerCase().includes(bankSearch.toLowerCase())
                    )
                    .map((bq) => {
                      const checked = selectedBankIds.includes(bq._id);
                      return (
                        <div
                          key={bq._id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs transition ${
                            checked ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200'
                          }`}
                        >
                          <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedBankIds((prev) =>
                                  prev.includes(bq._id) ? prev.filter((id) => id !== bq._id) : [...prev, bq._id]
                                )
                              }
                              className="rounded border-slate-300 text-blue-600 shrink-0"
                            />
                            <div className="truncate">
                              <span className="font-semibold text-blue-700 mr-2">
                                [{bq.subject} · {typeLabel(bq.questionType)}]
                              </span>
                              <MathText text={bq.questionText} />
                            </div>
                          </label>
                          <button
                            onClick={() => handleAssignFromBank(bq._id)}
                            className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showQuestionCreator && activeExam && (
        <QuestionCreatorModal
          examId={activeExam._id}
          initialQuestion={editingQuestion}
          onClose={() => {
            setShowQuestionCreator(false);
            setEditingQuestion(null);
            loadExams();
          }}
          onSaved={() => {
            setEditingQuestion(null);
            openManageQuestions(activeExam);
            loadExams();
          }}
        />
      )}

      {showImportQuestions && activeExam && (
        <ImportQuestionsModal
          defaultExamId={activeExam._id}
          onClose={() => {
            setShowImportQuestions(false);
            loadExams();
          }}
          onImported={() => {
            openManageQuestions(activeExam);
            loadExams();
          }}
        />
      )}

      {/* Leaderboard Modal */}
      {leaderboard && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">{leaderboard.exam?.examName} · Results</h2>
              <button onClick={() => setLeaderboard(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {leaderboard.attempts?.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No student submissions yet.</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-400">
                    <th className="pb-2">Rank</th>
                    <th className="pb-2">Student</th>
                    <th className="pb-2">Batch</th>
                    <th className="pb-2 text-right">Score</th>
                    <th className="pb-2 text-right">Accuracy</th>
                    <th className="pb-2 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.attempts.map((a: any, i: number) => (
                    <tr key={a._id}>
                      <td className="py-2.5 font-bold">#{a.rank || i + 1}</td>
                      <td className="py-2.5 font-medium text-slate-900">{a.studentId?.name || 'Student'}</td>
                      <td className="py-2.5 text-xs text-slate-500">{a.studentId?.batchName}</td>
                      <td className="py-2.5 text-right font-bold text-blue-700">
                        {a.obtainedMarks} / {a.totalMarks}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">{a.accuracy}%</td>
                      <td className="py-2.5 text-right">
                        {a.studentId?._id && (
                          <button
                            onClick={() => navigate(`/admin/exams/${leaderboard.exam._id}/student-result/${a.studentId._id}`)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 text-xs font-semibold transition cursor-pointer"
                          >
                            View Report
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      {monitorExam && (
        <LiveMonitorModal exam={monitorExam} onClose={() => setMonitorExam(null)} />
      )}
    </div>
  );
}
