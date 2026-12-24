import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { classLabel } from '../../components/EnrollmentFields';
import { MathText } from '../../components/MathText';
import { usePages } from '../../components/Pagination';
import { QUESTION_TYPE_OPTIONS } from '../../components/QuestionCreatorModal';
import { RecordsTable } from '../../components/RecordsTable';
import { StatusBadge } from '../../components/StatusBadge';
import { apiFetch } from '../../lib/api';

type ExamOption = { _id: string; examName: string; examCode: string; classNo: number; status: string; examCategory: string };
type QuestionItem = { key: string; text: string };
type PaperQuestion = {
  _id: string; questionCode: string; subject: string; sectionId?: string; questionType: string;
  questionText: string; passageText?: string; instructionText?: string; options?: QuestionItem[];
  leftColumn?: QuestionItem[]; rightColumn?: QuestionItem[]; correctAnswer?: string; solutionText?: string;
  positiveMarks: number; negativeMarks: number;
};
type Paper = { exam: ExamOption; questions: PaperQuestion[] };

function optionLabel(exam: ExamOption) {
  const status = exam.status === 'published' ? 'Scheduled' :
    exam.status === 'result_published' ? 'Results published' : exam.status;
  return [exam.examName, exam.examCode, classLabel(exam.classNo), status].join(' · ');
}

export function ExamPaperView({ examId, onSelect }: { examId: string; onSelect: (id: string) => void }) {
  const [exams, setExams] = useState<ExamOption[] | null>(null);
  const [search, setSearch] = useState('');
  const [listError, setListError] = useState('');
  const [paper, setPaper] = useState<Paper | null>(null);
  const [paperError, setPaperError] = useState<{ examId: string; message: string }>();

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/admin/exams', { signal: controller.signal })
      .then(data => setExams(data.exams))
      .catch(error => { if (!controller.signal.aborted) setListError(error.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!examId) return;
    const controller = new AbortController();
    apiFetch('/admin/exams/' + encodeURIComponent(examId), { signal: controller.signal })
      .then(data => setPaper(data))
      .catch(error => { if (!controller.signal.aborted) setPaperError({ examId, message: error.message }); });
    return () => controller.abort();
  }, [examId]);

  const visible = exams?.filter(exam => exam._id === examId || optionLabel(exam).toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl p-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <label className="grid gap-1 text-sm font-semibold">
          Find an exam
          <input type="search" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search name, code, class or status" className="rounded-lg border border-slate-200 bg-white p-2 font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Exam
          <select value={examId} onChange={e => onSelect(e.target.value)} disabled={!exams}
            className="min-w-0 rounded-lg border border-slate-200 bg-white p-2 font-normal">
            <option value="">{!exams && !listError ? 'Loading exams…' : 'Select an exam'}</option>
            {examId && !visible?.some(exam => exam._id === examId) && <option value={examId}>Selected exam</option>}
            {visible?.map(exam => <option key={exam._id} value={exam._id}>{optionLabel(exam)}</option>)}
          </select>
        </label>
        {listError && <p role="alert" className="text-sm text-rose-700">{listError}</p>}
        {exams && !visible?.length && <p role="status" className="text-sm text-slate-500">No matching exams.</p>}
      </div>
      {!examId ? <p className="text-sm text-slate-600">Select an exam to see the questions in its paper.</p> :
        paperError?.examId === examId ? <p role="alert" className="text-sm text-rose-700">{paperError.message}</p> :
        paper?.exam._id === examId ? <PaperContents key={examId} {...paper} /> :
        <p role="status" className="text-sm text-slate-600">Loading paper…</p>}
    </div>
  );
}

function PaperContents({ exam, questions }: Paper) {
  const numbered = questions.map((question, index) => ({ ...question, number: index + 1 }));
  const pager = usePages(numbered, 'questions', []);
  const marks = questions.reduce((total, question) => total + question.positiveMarks, 0);
  return (
    <section className="space-y-4" aria-label="Exam paper">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{exam.examName}</h2>
            <StatusBadge status={exam.status} />
          </div>
          <p className="text-sm text-slate-600">
            {[exam.examCode, classLabel(exam.classNo), exam.examCategory, questions.length + ' questions', marks + ' marks'].join(' · ')}
          </p>
        </div>
        {exam.status === 'draft' ? <Link className="btn-primary" to={'/admin/exams?manageQuestions=' + exam._id}>Manage draft questions</Link> :
          <p className="text-sm text-slate-600">Paper locked. Duplicate the exam in Tests &amp; Schedule to edit its questions.</p>}
      </div>
      <RecordsTable label="Exam questions" columns={['No.', 'Question', 'Section', 'Type', 'Marks']} footer={pager.controls}>
        {!questions.length && <tr><td colSpan={5}>No questions have been added to this paper.</td></tr>}
        {pager.rows.map(q => (
          <tr key={q._id}>
            <td>{q.number}</td>
            <td className="max-w-xl break-words">
              <p className="mb-1 font-mono text-xs">{q.questionCode}</p>
              {q.instructionText && <MathText text={q.instructionText} />}
              {q.passageText && <MathText text={q.passageText} />}
              <MathText text={q.questionText} />
              <details className="mt-2">
                <summary className="cursor-pointer font-semibold text-blue-900">Options, answer and solution</summary>
                {[q.options, q.leftColumn, q.rightColumn].map((items, index) => items?.length ?
                  <div key={index}>{items.map(item => <MathText key={item.key} text={item.key + '. ' + item.text} />)}</div> : null)}
                <p className="my-1 font-semibold text-emerald-700">Answer {q.correctAnswer || '—'}</p>
                {q.solutionText && <MathText text={q.solutionText} />}
              </details>
            </td>
            <td><strong>{q.subject}</strong>{q.sectionId && q.sectionId !== q.subject && <div>{q.sectionId}</div>}</td>
            <td>{QUESTION_TYPE_OPTIONS.find(type => type.value === q.questionType)?.label || q.questionType}</td>
            <td className="whitespace-nowrap">+{q.positiveMarks} / -{q.negativeMarks}</td>
          </tr>
        ))}
      </RecordsTable>
    </section>
  );
}
