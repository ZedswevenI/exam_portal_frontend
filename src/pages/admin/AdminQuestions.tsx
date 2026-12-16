import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { MathText } from '../../components/MathText';
import { QuestionCreatorModal, QUESTION_TYPE_OPTIONS } from '../../components/QuestionCreatorModal';
import { ImportQuestionsModal } from '../../components/ImportQuestionsModal';

export default function AdminQuestions() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics', 'Biology']);
  const [subject, setSubject] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const loadSubjects = () => {
    apiFetch('/admin/subjects')
      .then((res) => {
        if (res.subjects?.length) setSubjects(res.subjects);
      })
      .catch(() => {});
  };

  const loadQuestions = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (search) params.set('search', search);
    apiFetch(`/admin/questions?${params.toString()}`)
      .then((res) => setQuestions(res.questions || []))
      .catch(console.error)
      .finally(() => setLoading(false));
    loadSubjects();
  };

  useEffect(() => {
    loadQuestions();
  }, [subject]);

  const handleDelete = async (id: string) => {
    await apiFetch(`/admin/questions/${id}`, { method: 'DELETE' });
    loadQuestions();
  };

  const typeLabel = (val: string) => QUESTION_TYPE_OPTIONS.find((t) => t.value === val)?.label || val;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Question Bank</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create & manage all 8 NTA / JEE / NEET question types with LaTeX math support.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import Questions
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['', ...subjects].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => setSubject(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                subject === s
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s || 'All Subjects'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="">All Types</option>
            {QUESTION_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="">All Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadQuestions()}
              placeholder="Search topic or text..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-56"
            />
          </div>
          <button
            onClick={loadQuestions}
            className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading question bank...</div>
      ) : (
        <div className="space-y-3">
          {questions
            .filter((q) => !difficultyFilter || q.difficulty === difficultyFilter)
            .filter((q) => !typeFilter || q.questionType === typeFilter)
            .map((q) => (
            <div key={q._id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                    {q.subject}
                  </span>
                  <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    {typeLabel(q.questionType)}
                  </span>
                  <span className="text-slate-500 font-medium">{q.topic}</span>
                  <span className="text-slate-400">· {q.questionCode}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    +{q.positiveMarks} / -{q.negativeMarks}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold uppercase text-[10px]">
                    {q.difficulty}
                  </span>
                  <button
                    onClick={() => handleDelete(q._id)}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-sm text-slate-900">
                <MathText text={q.questionText} />
              </div>
              <div className="text-xs text-emerald-700 font-semibold">
                Key: {q.correctAnswer}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <QuestionCreatorModal
          onClose={() => {
            setShowAdd(false);
            loadSubjects();
          }}
          onSaved={loadQuestions}
        />
      )}
      {showImport && (
        <ImportQuestionsModal
          onClose={() => {
            setShowImport(false);
            loadSubjects();
          }}
          onImported={loadQuestions}
        />
      )}
    </div>
  );
}
