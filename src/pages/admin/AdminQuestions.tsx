import { Pagination } from '../../components/Pagination';
import { RecordsTable } from '../../components/RecordsTable';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { notify } from '../../components/Toast';
import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { MathText } from '../../components/MathText';
import { QuestionCreatorModal, QUESTION_TYPE_OPTIONS } from '../../components/QuestionCreatorModal';
import { ImportQuestionsModal } from '../../components/ImportQuestionsModal';
import { useSearchParams } from 'react-router-dom';
import { ExamPaperView } from './ExamPaperView';
import { classLabel } from '../../components/EnrollmentFields';
import { useAuth } from '../../lib/auth';

export default function AdminQuestions() {
  const [params, setParams] = useSearchParams();
  const byExam = params.get('view') === 'exam' || params.has('examId');
  return (
    <div className="space-y-6">
      <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736]">Question Bank</h1>
      <nav aria-label="Question bank views" className="flex flex-wrap gap-2">
        <button type="button" className={byExam ? 'btn-secondary' : 'btn-primary'} aria-pressed={!byExam}
          onClick={() => setParams({})}>Reusable Questions</button>
        <button type="button" className={byExam ? 'btn-primary' : 'btn-secondary'} aria-pressed={byExam}
          onClick={() => { if (!byExam) setParams({ view: 'exam' }); }}>By Exam</button>
      </nav>
      {byExam ? <ExamPaperView examId={params.get('examId') || ''}
        onSelect={examId => setParams(examId ? { view: 'exam', examId } : { view: 'exam' })} /> : <ReusableQuestions />}
    </div>
  );
}

function ReusableQuestions() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics', 'Biology']);
  const [subject, setSubject] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [classNo, setClassNo] = useState('');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any>(null);
  const [showImport, setShowImport] = useState(false);

  const loadSubjects = () => {
    apiFetch('/admin/subjects')
      .then((res) => {
        if (res.subjects?.length) setSubjects(res.subjects);
      })
      .catch(() => {});
  };

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [target, setTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const loadQuestions = () => setRevision(n => n + 1);

  useEffect(loadSubjects, []);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      subject, search: search.trim(), classNo, topic: topic.trim(), bankOnly: 'true', difficulty: difficultyFilter,
      questionType: typeFilter, page: String(page), size: String(size)
    });
    setLoading(true);
    setError('');
    const timeout = window.setTimeout(() => {
      apiFetch('/admin/questions?' + params, { signal: controller.signal })
        .then(res => {
          if (controller.signal.aborted) return;
          setQuestions(res.questions);
          setTotal(res.total);
          setPage(res.page);
        })
        .catch(err => {
          if (!controller.signal.aborted) setError(err.message || 'Could not load questions');
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, search || topic ? 250 : 0);
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [subject, search, classNo, topic, difficultyFilter, typeFilter, page, size, revision]);

  const handleDelete = async () => {
    if (!target || deleting) return;
    setDeleting(true);
    try {
      await apiFetch('/admin/questions/' + target._id, { method: 'DELETE' });
      setTarget(null);
      loadQuestions();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const typeLabel = (val: string) => QUESTION_TYPE_OPTIONS.find((t) => t.value === val)?.label || val;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-4">
        <div className="flex items-center gap-2.5">
          <button onClick={() => setShowImport(true)} className="btn-secondary">
            <Upload className="w-3.5 h-3.5 text-[#C89B3C]" />
            Import Questions
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus className="w-4 h-4 text-[#E5B94E]" />
            Add Question
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['', ...subjects].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => { setPage(1); setSubject(s); }}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                subject === s
                  ? 'bg-[#0B1736] text-white shadow-xs'
                  : 'bg-[#F5F7FB] text-slate-600 hover:bg-[#EEF3FA] hover:text-[#0B1736]'
              }`}
            >
              {s || 'All Subjects'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Class" value={classNo} onChange={e => { setPage(1); setClassNo(e.target.value); }}
            className="h-9 px-3 rounded-full border border-slate-200 bg-white text-xs font-semibold">
            <option value="">All Classes</option>
            {[5, 6, 7, 8, 9, 10, 11, 12, 13].map(n => <option key={n} value={n}>{classLabel(n)}</option>)}
          </select>
          <input type="search" aria-label="Topic or chapter" placeholder="Topic or chapter" value={topic}
            onChange={e => { setPage(1); setTopic(e.target.value); }}
            className="h-9 px-3 rounded-full border border-slate-200 bg-white text-xs w-36" />
          <select
            aria-label="Question type" value={typeFilter}
            onChange={(e) => { setPage(1); setTypeFilter(e.target.value); }}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Types</option>
            {QUESTION_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <select
            aria-label="Difficulty" value={difficultyFilter}
            onChange={(e) => { setPage(1); setDifficultyFilter(e.target.value); }}
            className="h-9 px-3.5 rounded-full border border-slate-200/80 bg-white text-xs font-semibold text-[#0B1736] focus:outline-none"
          >
            <option value="">All Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search" aria-label="Search questions"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              onKeyDown={(e) => e.key === 'Enter' && loadQuestions()}
              placeholder="Search code, topic or text..."
              className="h-9 pl-9 pr-4 rounded-full border border-slate-200/80 bg-white text-xs text-[#0B1736] placeholder:text-slate-400 w-48 focus:outline-none transition"
            />
          </div>
          <button
            onClick={loadQuestions}
            className="btn-sm h-9 bg-[#0B1736] hover:bg-[#152A62] text-white"
          >
            Search
          </button>
        </div>
      </div>

      {loading ? (
        <p role="status" className="text-center py-12 text-slate-500">Loading questions...</p>
      ) : error ? (
        <div role="alert" className="text-center py-12 text-rose-700">{error} <button className="btn-secondary" onClick={loadQuestions}>Retry</button></div>
      ) : (
        <RecordsTable label="Question bank" columns={['Question','Subject','Type','Marks','Actions']}
          footer={<Pagination total={total} label="questions" current={page} size={size} go={setPage}
            resize={n => { setPage(1); setSize(n); }} />}>
          {!questions.length && <tr><td colSpan={5}><p className="text-center py-8">No questions match your filters.</p></td></tr>}
          {questions.map(q => {
            const canModify = !user?.schoolId || (q.schoolId != null && String(q.schoolId) === String(user.schoolId));
            return (
              <tr key={q._id}>
                <td className="max-w-sm break-words">
                  <div className="text-[11px] mb-1 font-mono">{q.questionCode}</div>
                  <div className="text-sm text-[#0B1736] overflow-x-auto"><MathText text={q.questionText} /></div>
                  <details className="mt-2">
                    <summary className="cursor-pointer font-semibold text-blue-900">Answer and solution</summary>
                    {q.options?.map((o: any) => <MathText key={o.key} text={o.key + '. ' + o.text} />)}
                    <p className="font-semibold text-emerald-700 my-1">Key: {q.correctAnswer || 'Manual grading'}</p>
                    {q.solutionText && <MathText text={q.solutionText} />}
                  </details>
                </td>
                <td><strong>{q.subject}</strong><div className="mt-1">{q.topic || q.chapter}</div>
                  {q.classNo && <div>{classLabel(q.classNo)}</div>}</td>
                <td>{typeLabel(q.questionType)}<div className="mt-1 capitalize">{q.difficulty}</div></td>
                <td className="whitespace-nowrap">+{q.positiveMarks} / -{q.negativeMarks}</td>
                <td>
                  <div className="flex items-center gap-1 whitespace-nowrap">
                    <button
                      type="button"
                      className="btn-icon hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={canModify ? 'Edit question' : 'Shared questions can only be edited by Super Admin'}
                      aria-label="Edit question"
                      disabled={!canModify}
                      onClick={() => setEditingQuestion(q)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon hover:text-rose-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={canModify ? 'Delete question' : 'Shared questions can only be deleted by Super Admin'}
                      aria-label="Delete question"
                      disabled={!canModify}
                      onClick={() => setTarget(q)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </RecordsTable>
      )}

      <ConfirmDialog open={!!target} title="Delete question?" variant="danger" busy={deleting}
        description={'Remove ' + target?.questionCode + ' from the question bank? Existing exam copies will remain.'}
        confirmLabel="Delete question" onCancel={() => setTarget(null)} onConfirm={handleDelete} />

      {(showAdd || editingQuestion) && (
        <QuestionCreatorModal
          key={editingQuestion?._id || 'new'}
          initialQuestion={editingQuestion}
          onClose={() => {
            setShowAdd(false);
            setEditingQuestion(null);
            loadSubjects();
          }}
          onSaved={() => {
            notify.success(editingQuestion ? 'Question updated' : 'Question added');
            loadQuestions();
          }}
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
