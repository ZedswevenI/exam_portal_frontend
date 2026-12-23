import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { notify } from './Toast';

interface SubjectSelectProps {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  showInlineNewButton?: boolean;
  label?: string;
  labelClassName?: string;
}

export function SubjectSelect({
  value,
  onChange,
  className = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white',
  showInlineNewButton = false,
  label,
  labelClassName = 'block text-[11px] font-semibold text-slate-600'
}: SubjectSelectProps) {
  const [subjects, setSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics', 'Biology']);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/admin/subjects')
      .then((res) => {
        if (res.subjects?.length) setSubjects(res.subjects);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await apiFetch('/admin/subjects', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed })
      });
      setSubjects((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
      onChange(trimmed);
      setNewName('');
      setCreating(false);
    } catch (err: any) {
      notify.error(err.message || 'Failed to create subject');
    } finally {
      setSaving(false);
    }
  };

  const allOptions = value && !subjects.includes(value) ? [...subjects, value] : subjects;

  return (
    <div>
      {(label || showInlineNewButton) && (
        <div className="flex items-center justify-between mb-1">
          {label ? <label className={labelClassName}>{label}</label> : <span />}
          {showInlineNewButton && (
            <button
              type="button"
              onClick={() => setCreating((p) => !p)}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              {creating ? 'Cancel' : '+ New'}
            </button>
          )}
        </div>
      )}

      {creating ? (
        <div className="flex gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
            placeholder="e.g. English"
            className="w-full px-2.5 py-1.5 rounded-xl border border-blue-300 text-xs focus:outline-none focus:border-blue-600 bg-white"
            autoFocus
          />
          <button
            type="button"
            disabled={saving || !newName.trim()}
            onClick={handleCreate}
            className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            {saving ? '...' : 'Add'}
          </button>
        </div>
      ) : (
        <select
          value={value}
          onChange={(e) => {
            if (e.target.value === '__create__') {
              setCreating(true);
            } else {
              onChange(e.target.value);
            }
          }}
          className={className}
        >
          {allOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          <option value="__create__">+ Create New Subject...</option>
        </select>
      )}
    </div>
  );
}
