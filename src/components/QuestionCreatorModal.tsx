import React, { useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { notify } from './Toast';
import { MathText } from './MathText';
import { SubjectSelect } from './SubjectSelect';

const NTA_DEFAULTS: Record<string, { pos: number; neg: number; partial: boolean }> = {
  mcq_single: { pos: 4, neg: 1, partial: false },
  mcq_multi: { pos: 4, neg: 1, partial: true },
  integer: { pos: 4, neg: 1, partial: false },
  numeric: { pos: 4, neg: 1, partial: false },
  true_false: { pos: 2, neg: 1, partial: false },
  subjective: { pos: 4, neg: 0, partial: false },
  passage_qns: { pos: 4, neg: 1, partial: false },
  matrix: { pos: 8, neg: 1, partial: true }
};

export const QUESTION_TYPE_OPTIONS = [
  { value: 'mcq_single', label: 'MCQ (Single Answer)' },
  { value: 'mcq_multi', label: 'MCQ (Multiple Answers)' },
  { value: 'integer', label: 'Integer' },
  { value: 'numeric', label: 'Numerical' },
  { value: 'true_false', label: 'True / False' },
  { value: 'subjective', label: 'Subjective Type' },
  { value: 'passage_qns', label: 'Text Based (Passage)' },
  { value: 'matrix', label: 'Matrix Type (Match Questions)' }
];

interface Props {
  examId?: string | null;
  defaultSubject?: string;
  initialQuestion?: any;
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_MCQ_OPTIONS = () => [
  { key: 'A', text: '', isCorrect: true },
  { key: 'B', text: '', isCorrect: false },
  { key: 'C', text: '', isCorrect: false },
  { key: 'D', text: '', isCorrect: false }
];

const MCQ_TYPES = ['mcq_single', 'mcq_multi', 'passage_qns'];

export const QuestionCreatorModal: React.FC<Props> = ({
  examId = null,
  defaultSubject = 'Physics',
  initialQuestion = null,
  onClose,
  onSaved
}) => {
  const initialCorrectKeys = String(initialQuestion?.correctAnswer ?? '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const [subject, setSubject] = useState(initialQuestion?.subject || defaultSubject);
  const [questionType, setQuestionType] = useState(initialQuestion?.questionType || 'mcq_single');
  const [classNo, setClassNo] = useState(initialQuestion?.classNo ?? 12);
  const [difficulty, setDifficulty] = useState(initialQuestion?.difficulty || 'medium');
  const [topic, setTopic] = useState(initialQuestion?.topic || '');
  const [subTopic, setSubTopic] = useState(initialQuestion?.subTopic || '');
  const [tagsInput, setTagsInput] = useState(Array.isArray(initialQuestion?.tags) ? initialQuestion.tags.join(', ') : '');

  const [positiveMarks, setPositiveMarks] = useState(initialQuestion?.positiveMarks ?? 4);
  const [negativeMarks, setNegativeMarks] = useState(initialQuestion?.negativeMarks ?? 1);
  const [hasPartialMarking, setHasPartialMarking] = useState(Boolean(initialQuestion?.hasPartialMarking));
  const [partialMarkPerCorrect, setPartialMarkPerCorrect] = useState(initialQuestion?.partialMarkPerCorrect ?? 1);
  const [numericMin, setNumericMin] = useState<string>(
    initialQuestion?.numericMin !== null && initialQuestion?.numericMin !== undefined ? String(initialQuestion.numericMin) : ''
  );
  const [numericMax, setNumericMax] = useState<string>(
    initialQuestion?.numericMax !== null && initialQuestion?.numericMax !== undefined ? String(initialQuestion.numericMax) : ''
  );

  const [enablePassage, setEnablePassage] = useState(Boolean(initialQuestion?.enablePassage || initialQuestion?.passageText));
  const [passageText, setPassageText] = useState(initialQuestion?.passageText || '');
  const [enableInstruction, setEnableInstruction] = useState(Boolean(initialQuestion?.enableInstruction || initialQuestion?.instructionText));
  const [instructionText, setInstructionText] = useState(initialQuestion?.instructionText || '');
  const [enableSolution, setEnableSolution] = useState(
    initialQuestion ? Boolean(initialQuestion.enableSolution ?? initialQuestion.solutionText) : true
  );
  const [solutionText, setSolutionText] = useState(initialQuestion?.solutionText || '');

  const [questionText, setQuestionText] = useState(initialQuestion?.questionText || '');
  const [options, setOptions] = useState(
    MCQ_TYPES.includes(initialQuestion?.questionType) &&
      Array.isArray(initialQuestion?.options) &&
      initialQuestion.options.length
      ? initialQuestion.options.map((o: any) => ({
          key: o.key,
          text: o.text || '',
          isCorrect: Boolean(o.isCorrect || initialCorrectKeys.includes(String(o.key).trim().toUpperCase()))
        }))
      : DEFAULT_MCQ_OPTIONS()
  );
  const [scalarAnswer, setScalarAnswer] = useState(
    ['integer', 'numeric', 'subjective'].includes(initialQuestion?.questionType)
      ? String(initialQuestion?.correctAnswer ?? '')
      : ''
  );
  const [trueFalseAnswer, setTrueFalseAnswer] = useState(
    initialQuestion?.questionType === 'true_false'
      ? String(initialQuestion?.correctAnswer || 'True').trim().toLowerCase() === 'false'
        ? 'False'
        : 'True'
      : 'True'
  );
  const [matrixLeft, setMatrixLeft] = useState(
    Array.isArray(initialQuestion?.leftColumn) && initialQuestion.leftColumn.length
      ? initialQuestion.leftColumn.map((item: any) => ({ key: item.key, text: item.text || '' }))
      : [
          { key: 'A', text: '' },
          { key: 'B', text: '' },
          { key: 'C', text: '' },
          { key: 'D', text: '' }
        ]
  );
  const [matrixRight, setMatrixRight] = useState(
    Array.isArray(initialQuestion?.rightColumn) && initialQuestion.rightColumn.length
      ? initialQuestion.rightColumn.map((item: any) => ({ key: item.key, text: item.text || '' }))
      : [
          { key: 'P', text: '' },
          { key: 'Q', text: '' },
          { key: 'R', text: '' },
          { key: 'S', text: '' }
        ]
  );
  const [matrixAnswer, setMatrixAnswer] = useState(
    initialQuestion?.questionType === 'matrix' ? String(initialQuestion?.correctAnswer ?? 'A-P, B-Q, C-R, D-S') : 'A-P, B-Q, C-R, D-S'
  );
  const [saving, setSaving] = useState(false);

  const handleTypeChange = (nextType: string) => {
    setQuestionType(nextType);
    const def = NTA_DEFAULTS[nextType] || NTA_DEFAULTS.mcq_single;
    setPositiveMarks(def.pos);
    setNegativeMarks(def.neg);
    setHasPartialMarking(def.partial);
    if (nextType === 'passage_qns') setEnablePassage(true);
    if (MCQ_TYPES.includes(nextType)) {
      setOptions((prev) => {
        if (!prev.length || prev.every((o) => o.key === 'True' || o.key === 'False')) {
          return DEFAULT_MCQ_OPTIONS();
        }
        if (nextType !== 'mcq_multi') {
          const firstCorrect = prev.findIndex((o) => o.isCorrect);
          const keep = firstCorrect >= 0 ? firstCorrect : 0;
          return prev.map((o, i) => ({ ...o, isCorrect: i === keep }));
        }
        return prev;
      });
    }
  };

  const toggleCorrectOption = (key: string) => {
    setOptions((prev) =>
      prev.map((o) => {
        if (questionType === 'mcq_multi') {
          return o.key === key ? { ...o, isCorrect: !o.isCorrect } : o;
        }
        return { ...o, isCorrect: o.key === key };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalCorrectAnswer = scalarAnswer;
      let finalOptions: any[] = [];

      if (['mcq_single', 'mcq_multi', 'passage_qns'].includes(questionType)) {
        finalOptions = options;
        finalCorrectAnswer = options
          .filter((o) => o.isCorrect)
          .map((o) => o.key)
          .join(',');
        if (!finalCorrectAnswer) {
          notify.error('Please select at least one correct option.');
          setSaving(false);
          return;
        }
      } else if (questionType === 'true_false') {
        finalCorrectAnswer = trueFalseAnswer;
        finalOptions = [
          { key: 'True', text: 'True', isCorrect: trueFalseAnswer === 'True' },
          { key: 'False', text: 'False', isCorrect: trueFalseAnswer === 'False' }
        ];
      } else if (questionType === 'matrix') {
        finalCorrectAnswer = matrixAnswer.trim();
        if (!finalCorrectAnswer) {
          notify.error('Please enter the correct mapping pairs.');
          setSaving(false);
          return;
        }
      }

      const payload = {
        examId: examId || null,
        sectionId: examId
          ? initialQuestion?.sectionId && initialQuestion.subject === subject
            ? initialQuestion.sectionId
            : subject.slice(0, 3).toUpperCase()
          : null,
        subject,
        classNo,
        topic: topic.trim() || subject,
        subTopic,
        questionType,
        difficulty,
        positiveMarks: Number(positiveMarks),
        negativeMarks: Number(negativeMarks),
        hasPartialMarking,
        partialMarkPerCorrect: Number(partialMarkPerCorrect),
        numericMin: questionType === 'numeric' && numericMin !== '' ? Number(numericMin) : null,
        numericMax: questionType === 'numeric' && numericMax !== '' ? Number(numericMax) : null,
        enablePassage,
        passageText: enablePassage ? passageText : '',
        enableInstruction,
        instructionText: enableInstruction ? instructionText : '',
        enableSolution,
        solutionText: enableSolution ? solutionText : '',
        questionText,
        options: finalOptions,
        leftColumn: questionType === 'matrix' ? matrixLeft : [],
        rightColumn: questionType === 'matrix' ? matrixRight : [],
        correctAnswer: finalCorrectAnswer,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isBankQuestion: initialQuestion ? Boolean(initialQuestion.isBankQuestion) : !examId
      };

      if (initialQuestion?._id) {
        await apiFetch(`/admin/questions/${initialQuestion._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiFetch('/admin/questions', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      notify.error(err.message || 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const supportsPartial = questionType === 'mcq_multi' || questionType === 'matrix';

  return (
    <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl my-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialQuestion ? 'Edit Question' : examId ? 'Add Question to Exam' : 'Add Question to Bank'}
            </h2>
            <p className="text-xs text-slate-500">Supports all 8 NTA / JEE / NEET question formats & LaTeX</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Row 1: Subject, Type, Class, Difficulty */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <SubjectSelect
                label="Subject"
                showInlineNewButton
                value={subject}
                onChange={setSubject}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Question Type</label>
              <select
                value={questionType}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {QUESTION_TYPE_OPTIONS.map((qt) => (
                  <option key={qt.value} value={qt.value}>
                    {qt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Class</label>
              <select
                value={classNo}
                onChange={(e) => setClassNo(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {[5, 6, 7, 8, 9, 10, 11, 12].map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
                <option value={13}>12th Pass</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Row 2: Topic, Subtopic, Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic (e.g. Rolling motion)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              value={subTopic}
              onChange={(e) => setSubTopic(e.target.value)}
              placeholder="Sub-topic (optional)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tags (comma-separated, e.g. PYQ, JEE2025)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          {/* Row 3: Marking Scheme & Partial Marking */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Positive Marks (+)</label>
              <input
                type="number"
                step="0.5"
                value={positiveMarks}
                onChange={(e) => setPositiveMarks(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Negative Marks (-)</label>
              <input
                type="number"
                step="0.25"
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            {supportsPartial && (
              <>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pb-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasPartialMarking}
                    onChange={(e) => setHasPartialMarking(e.target.checked)}
                  />
                  Partial Marking
                </label>
                {hasPartialMarking && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Partial / Correct</label>
                    <input
                      type="number"
                      step="0.5"
                      value={partialMarkPerCorrect}
                      onChange={(e) => setPartialMarkPerCorrect(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Toggles: Passage, Instruction, Solution */}
          <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={enablePassage} onChange={(e) => setEnablePassage(e.target.checked)} />
              Enable Passage
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={enableInstruction} onChange={(e) => setEnableInstruction(e.target.checked)} />
              Enable Instruction
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={enableSolution} onChange={(e) => setEnableSolution(e.target.checked)} />
              Enable Solution
            </label>
          </div>

          {enablePassage && (
            <textarea
              value={passageText}
              onChange={(e) => setPassageText(e.target.value)}
              placeholder="Passage / Comprehension paragraph (supports LaTeX $...$)..."
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/30 text-xs"
            />
          )}

          {enableInstruction && (
            <input
              value={instructionText}
              onChange={(e) => setInstructionText(e.target.value)}
              placeholder="Special question instruction..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          )}

          {/* Question Text + Live KaTeX Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Question Statement *
            </label>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Enter question statement..."
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            {questionText && (
              <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="font-bold text-slate-400 block mb-1">Live Preview:</span>
                <MathText text={questionText} />
              </div>
            )}
          </div>

          {/* Type-Specific Answer Editors */}
          {['mcq_single', 'mcq_multi', 'passage_qns'].includes(questionType) && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                Options ({questionType === 'mcq_multi' ? 'Select one or more correct' : 'Select single correct'})
              </div>
              {options.map((opt, idx) => (
                <div key={opt.key} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCorrectOption(opt.key)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold border cursor-pointer ${
                      opt.isCorrect
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                    title="Mark as correct"
                  >
                    {opt.key}
                  </button>
                  <input
                    value={opt.text}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                      )
                    }
                    placeholder={`Option ${opt.key} text`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    required
                  />
                </div>
              ))}
            </div>
          )}

          {(questionType === 'numeric' || questionType === 'integer') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Correct {questionType === 'integer' ? 'Integer' : 'Numerical'} Answer *
                </label>
                <input
                  value={scalarAnswer}
                  onChange={(e) => setScalarAnswer(e.target.value)}
                  placeholder={questionType === 'integer' ? 'e.g. 8' : 'e.g. 2.54'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  required
                />
              </div>
              {questionType === 'numeric' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Range Min (optional)</label>
                    <input
                      type="number"
                      step="any"
                      value={numericMin}
                      onChange={(e) => setNumericMin(e.target.value)}
                      placeholder="e.g. 2.50"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Range Max (optional)</label>
                    <input
                      type="number"
                      step="any"
                      value={numericMax}
                      onChange={(e) => setNumericMax(e.target.value)}
                      placeholder="e.g. 2.58"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {questionType === 'true_false' && (
            <div className="flex gap-3">
              {['True', 'False'].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTrueFalseAnswer(val)}
                  className={`px-5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    trueFalseAnswer === val
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          )}

          {questionType === 'subjective' && (
            <textarea
              value={scalarAnswer}
              onChange={(e) => setScalarAnswer(e.target.value)}
              placeholder="Model answer / marking rubric for subjective evaluation..."
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          )}

          {questionType === 'matrix' && (
            <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-600">Column I (Left)</div>
                  {matrixLeft.map((item, idx) => (
                    <div key={item.key} className="flex items-center gap-1.5">
                      <span className="text-xs font-bold w-5">{item.key}</span>
                      <input
                        value={item.text}
                        onChange={(e) =>
                          setMatrixLeft((prev) => prev.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))
                        }
                        placeholder={`Row ${item.key}`}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-600">Column II (Right)</div>
                  {matrixRight.map((item, idx) => (
                    <div key={item.key} className="flex items-center gap-1.5">
                      <span className="text-xs font-bold w-5">{item.key}</span>
                      <input
                        value={item.text}
                        onChange={(e) =>
                          setMatrixRight((prev) => prev.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))
                        }
                        placeholder={`Col ${item.key}`}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Correct Mapping Pairs (comma-separated, e.g. A-P, B-Q, C-R, D-S)
                </label>
                <input
                  value={matrixAnswer}
                  onChange={(e) => setMatrixAnswer(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
            </div>
          )}

          {enableSolution && (
            <textarea
              value={solutionText}
              onChange={(e) => setSolutionText(e.target.value)}
              placeholder="Step-by-step solution explanation..."
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : initialQuestion ? 'Update Question' : 'Save Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
