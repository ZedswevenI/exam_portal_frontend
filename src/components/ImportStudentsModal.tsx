import React, { useState } from 'react';
import { Upload, Download, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface Props {
  onClose: () => void;
  onImported: () => void;
}

const SAMPLE_STUDENTS_CSV = [
  'rollNo,name,email,mobile,class-sec,batchName,password',
  '3207,Adithi A,adithi@school.in,9876500001,VIII - D,VIII - D,Student@123',
  '3208,Vikram Aditya,vikram@school.in,9876500002,X - A,X - A,Student@123'
].join('\n');

function parseCSV(text: string): any[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj: any = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
}

export function ImportStudentsModal({ onClose, onImported }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_STUDENTS_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-students-import.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    setResult(null);
    const text = await file.text();
    try {
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : parsed.students || [];
        setRows(list);
      } else {
        setRows(parseCSV(text));
      }
    } catch (err: any) {
      setError('Failed to parse file: ' + err.message);
      setRows([]);
    }
  };

  const handleImport = async () => {
    if (!rows.length) return;
    setImporting(true);
    setError('');
    try {
      const res = await apiFetch('/admin/students/import', {
        method: 'POST',
        body: JSON.stringify({ students: rows })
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
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Import Students (CSV / JSON)</h3>
            <p className="text-xs text-slate-500">Bulk-create student logins &amp; exam access for your school.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div className="text-xs text-slate-600">
            Need a template? Download the sample CSV and fill in your student rows.
          </div>
          <button
            type="button"
            onClick={downloadSample}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-blue-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample CSV
          </button>
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-6 text-center cursor-pointer transition">
          <Upload className="w-6 h-6 text-blue-600 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">
            {fileName || 'Click to upload .csv or .json file'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Columns: rollNo, name, email, mobile, class-sec, batchName, password</div>
          <input type="file" accept=".csv,.json" onChange={handleFile} className="hidden" />
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {result && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {result.message} ({result.skippedCount || 0} skipped)
            </div>
            {result.errors?.length > 0 && (
              <div className="text-amber-800 mt-1">{result.errors.slice(0, 3).join(' · ')}</div>
            )}
          </div>
        )}

        {rows.length > 0 && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 border-b border-slate-200">
              Preview ({rows.length} student row{rows.length > 1 ? 's' : ''})
            </div>
            <div className="max-h-44 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/70 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Roll No</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Class - Sec</th>
                    <th className="px-3 py-2">Batch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 10).map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-1.5 font-mono-num text-slate-700">{r.rollNo || r['roll no'] || 'Auto'}</td>
                      <td className="px-3 py-1.5 font-medium text-slate-900">{r.name}</td>
                      <td className="px-3 py-1.5 text-slate-600">{r.email}</td>
                      <td className="px-3 py-1.5 text-slate-600">{r['class-sec'] || r.classSec || r.classLevel || '—'}</td>
                      <td className="px-3 py-1.5 text-slate-600">{r.batchName || r['class-sec'] || '—'}</td>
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
            disabled={!rows.length || importing}
            onClick={handleImport}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {importing ? 'Importing...' : `Import ${rows.length || ''} Students`}
          </button>
        </div>
      </div>
    </div>
  );
}
