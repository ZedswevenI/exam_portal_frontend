import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Upload, Download, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SubjectSelect } from './SubjectSelect';

interface Props {
  defaultExamId?: string;
  onClose: () => void;
  onImported: () => void;
}

const SAMPLE_TAGGED_TXT = `[SORT] 1
@QS
Which of the following is a vector quantity?
@QE
@OS
(A) Mass
(B) Temperature
(C) Velocity
(D) Energy
@OE
@SS
Velocity has both magnitude and direction, so it is a vector quantity.
@SE
@TagS
QT:SCO
CA:C
CM:4,WM:1,
@TagE
[SORT] 2
@QS
Which of the following are fundamental forces of nature?
@QE
@OS
(A) Gravitational force
(B) Frictional force
(C) Electromagnetic force
(D) Strong nuclear force
@OE
@TagS
QT:MCO
CA:A,C,D
CM:4, PM:1,WM:2,
@TagE
[SORT] 3
@QS
The value of g at surface of Earth is approximately ___ m/s².
@QE
@TagS
QT:INT
CA:10
CM:4, WM:0,
@TagE
[SORT] 4
@QS
Calculate the resistance in ohms for V = 5V and I = 0.5A.
@QE
@TagS
QT:NUM
CA:10
CM:4, WM:0,
@TagE
[SORT] 5
@QS
Light travels faster in a denser medium.
@QE
@TagS
QT:TF
CA:F
CM:2, WM:1,
@TagE
[SORT] 6
@QS
Explain the principle of conservation of energy with an example.
@QE
@TagS
QT:SUB
CM:4, WM:0,
@TagE
[SORT] 7
@QS
Read the passage and answer: which unit measures force?
@QE
@OS
(A) Joule
(B) Newton
(C) Pascal
(D) Watt
@OE
@TagS
QT:COM
CA:B
CM:4, WM:1,
@TagE
[SORT] 8
@QS
Match the following physical quantities with their SI units.
@QE
@OS
(A) L: Force
(B) L: Pressure
(C) L: Energy
(D) L: Power
(P) R: Newton
(Q) R: Pascal
(R) R: Joule
(S) R: Watt
@OE
@TagS
QT:MTM
CA:A:P,B:Q,C:R,D:S
CM:8, PM:2,WM:0,
@TagE`;

const QT_MAP: Record<string, string> = {
  SCO: 'mcq_single',
  MCO: 'mcq_multi',
  INT: 'integer',
  NUM: 'numeric',
  TF: 'true_false',
  SUB: 'subjective',
  COM: 'passage_qns',
  MTM: 'matrix'
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function buildDocxBlob(text: string): Promise<Blob> {
  const zip = new JSZip();
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(
      (line) =>
        `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`
    )
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );

  zip.folder('_rels')?.file(
    '.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.folder('word')?.file(
    'document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphs}<w:sectPr/></w:body>
</w:document>`
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
}

async function extractTextFromDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docXml = await zip.file('word/document.xml')?.async('string');
  if (!docXml) throw new Error('Invalid Word (.docx) file: word/document.xml not found');

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(docXml, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
  const lines = paragraphs.map((p) => {
    const texts = Array.from(p.getElementsByTagNameNS('*', 't')).map((t) => t.textContent || '');
    return texts.join('');
  });
  return lines.join('\n');
}

function extractBetween(block: string, startTag: string, endTag: string): string {
  const sIdx = block.indexOf(startTag);
  if (sIdx === -1) return '';
  const eIdx = block.indexOf(endTag, sIdx + startTag.length);
  if (eIdx === -1) return '';
  return block.slice(sIdx + startTag.length, eIdx).trim();
}

function parseTaggedQuestions(rawText: string, defaultSubject: string, defaultTopic: string): any[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/(?=\[SORT\]\s*\d+)/i)
    .map((b) => b.trim())
    .filter((b) => b.includes('@QS'));

  return blocks.map((block, idx) => {
    const sortMatch = block.match(/\[SORT\]\s*(\d+)/i);
    const sortOrder = sortMatch ? Number(sortMatch[1]) : idx + 1;

    const questionText = extractBetween(block, '@QS', '@QE');
    const optionsRaw = extractBetween(block, '@OS', '@OE');
    const solutionText = extractBetween(block, '@SS', '@SE');
    const tagBlock = extractBetween(block, '@TagS', '@TagE');

    const qtMatch = tagBlock.match(/QT\s*:\s*([A-Za-z_]+)/i);
    const qtCode = (qtMatch ? qtMatch[1] : 'SCO').toUpperCase();
    const questionType = QT_MAP[qtCode] || qtCode.toLowerCase();

    const caMatch = tagBlock.match(/CA\s*:\s*([^\n\r]+)/i);
    let correctAnswer = caMatch ? caMatch[1].trim() : '';
    if (questionType === 'true_false') {
      if (correctAnswer.toUpperCase() === 'T') correctAnswer = 'True';
      else if (correctAnswer.toUpperCase() === 'F') correctAnswer = 'False';
    }

    const cmMatch = tagBlock.match(/CM\s*:\s*([\d.]+)/i);
    const pmMatch = tagBlock.match(/PM\s*:\s*([\d.]+)/i);
    const wmMatch = tagBlock.match(/WM\s*:\s*([\d.]+)/i);

    const positiveMarks = cmMatch ? Number(cmMatch[1]) : 4;
    const partialMarkPerCorrect = pmMatch ? Number(pmMatch[1]) : 0;
    const negativeMarks = wmMatch ? Number(wmMatch[1]) : 0;

    const options: any[] = [];
    const leftColumn: any[] = [];
    const rightColumn: any[] = [];

    if (optionsRaw) {
      const optLines = optionsRaw.split('\n').map((l) => l.trim()).filter(Boolean);
      for (const line of optLines) {
        const m = line.match(/^\(([A-Za-z0-9]+)\)\s*(.+)$/);
        if (!m) continue;
        const key = m[1].toUpperCase();
        const val = m[2].trim();
        if (questionType === 'matrix') {
          if (/^L\s*:/i.test(val)) {
            leftColumn.push({ key, text: val.replace(/^L\s*:\s*/i, '').trim() });
          } else if (/^R\s*:/i.test(val)) {
            rightColumn.push({ key, text: val.replace(/^R\s*:\s*/i, '').trim() });
          } else {
            leftColumn.push({ key, text: val });
          }
        } else {
          options.push({ key, text: val });
        }
      }
    }

    return {
      sortOrder,
      subject: defaultSubject,
      topic: defaultTopic,
      questionType,
      difficulty: 'medium',
      positiveMarks,
      negativeMarks,
      hasPartialMarking: partialMarkPerCorrect > 0,
      partialMarkPerCorrect,
      questionText,
      options,
      leftColumn,
      rightColumn,
      correctAnswer,
      solutionText,
      tags: [qtCode]
    };
  });
}

export function ImportQuestionsModal({ defaultExamId = '', onClose, onImported }: Props) {
  const [rawText, setRawText] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [examId, setExamId] = useState(defaultExamId);
  const [defaultSubject, setDefaultSubject] = useState('Physics');
  const [defaultTopic, setDefaultTopic] = useState('General');
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/exams')
      .then((res) => setExams(res.exams || []))
      .catch(() => {});
  }, []);

  const parseInput = (text: string, subj = defaultSubject, top = defaultTopic) => {
    setError('');
    if (!text.trim()) {
      setQuestions([]);
      return;
    }
    try {
      const trimmed = text.trim();
      if (!trimmed.includes('@QS') && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        const parsed = JSON.parse(text);
        setQuestions(Array.isArray(parsed) ? parsed : parsed.questions || []);
      } else {
        const parsedQs = parseTaggedQuestions(text, subj, top);
        if (!parsedQs.length) {
          setError('No valid @QS / @QE question blocks found in the uploaded file.');
        }
        setQuestions(parsedQs);
      }
    } catch (err: any) {
      setError('Could not parse file: ' + err.message);
      setQuestions([]);
    }
  };

  const downloadSampleDocx = async () => {
    const blob = await buildDocxBlob(SAMPLE_TAGGED_TXT);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-questions-import.docx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    setError('');
    try {
      const text = file.name.toLowerCase().endsWith('.docx')
        ? await extractTextFromDocx(file)
        : await file.text();
      setRawText(text);
      parseInput(text);
    } catch (err: any) {
      setError('Failed to read file: ' + err.message);
      setQuestions([]);
    }
  };

  const handleImport = async () => {
    if (!questions.length) return;
    setImporting(true);
    setError('');
    try {
      const res = await apiFetch('/admin/questions/import', {
        method: 'POST',
        body: JSON.stringify({
          questions,
          examId: examId || null
        })
      });
      setResult(res);
      onImported();
    } catch (err: any) {
      setError(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Import Questions (Word .docx / @QS Format)</h3>
            <p className="text-xs text-slate-500">
              Supports all 8 types: <code className="bg-slate-100 px-1 rounded">SCO, MCO, INT, NUM, TF, SUB, COM, MTM</code>.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sample Download */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <span className="text-xs font-medium text-slate-600">
            Download the Word (<code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">.docx</code>) template, add your questions, and upload it below:
          </span>
          <button
            type="button"
            onClick={downloadSampleDocx}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-blue-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample (Word .docx)
          </button>
        </div>

        {/* Subject, Topic, Destination */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <SubjectSelect
              label="Default Subject"
              labelClassName="block text-xs font-semibold text-slate-700"
              showInlineNewButton
              value={defaultSubject}
              onChange={(val) => {
                setDefaultSubject(val);
                if (rawText) parseInput(rawText, val, defaultTopic);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Default Topic</label>
            <input
              type="text"
              value={defaultTopic}
              onChange={(e) => {
                setDefaultTopic(e.target.value);
                if (rawText) parseInput(rawText, defaultSubject, e.target.value);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Destination</label>
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="">Question Bank</option>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  Exam: {ex.examName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* File Upload */}
        <label className="block border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-6 text-center cursor-pointer transition">
          <Upload className="w-6 h-6 text-blue-600 mx-auto mb-1.5" />
          <div className="text-sm font-semibold text-slate-800">
            {fileName || 'Click to upload Word (.docx) file'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Also supports .txt and .json files</div>
          <input type="file" accept=".docx,.txt,.json" onChange={handleFile} className="hidden" />
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {result && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {result.message}
          </div>
        )}

        {questions.length > 0 && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 border-b border-slate-200">
              Parsed Preview ({questions.length} question{questions.length > 1 ? 's' : ''})
            </div>
            <div className="max-h-48 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/70 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Question</th>
                    <th className="px-3 py-2">Key</th>
                    <th className="px-3 py-2">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {questions.map((q, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-mono-num text-slate-500">{q.sortOrder ?? i + 1}</td>
                      <td className="px-3 py-1.5 font-semibold text-blue-700">{q.questionType}</td>
                      <td className="px-3 py-1.5 text-slate-800 truncate max-w-[260px]">{q.questionText}</td>
                      <td className="px-3 py-1.5 font-mono-num font-bold text-emerald-700">{q.correctAnswer || '—'}</td>
                      <td className="px-3 py-1.5 font-mono-num text-slate-600">
                        +{q.positiveMarks}/-{q.negativeMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!questions.length || importing}
            onClick={handleImport}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {importing ? 'Importing...' : `Import ${questions.length || ''} Questions`}
          </button>
        </div>
      </div>
    </div>
  );
}
