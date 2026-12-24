import React from 'react';

export const levels = ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', '12th passed'];
export const classLabel = (n: number) => n === 13 ? '12th passed' : 'Class ' + n;
export const tracks = ['JEE Main', 'JEE Advanced', 'NEET', 'Foundation'];

export function EnrollmentFields({ batches, level, target, batch, setLevel, setTarget, setBatch, original }: {
  batches: any[]; level: string; target: string; batch: string; original?: string;
  setLevel: (v: string) => void; setTarget: (v: string) => void; setBatch: (v: string) => void;
}) {
  const options = batches.filter(b => b.isActive !== false && b.classLevel === level && b.targetExam === target);
  const choices = [...new Set([...tracks, ...batches.map(b => b.targetExam), target].filter(Boolean))];
  const control = 'block w-full mt-1.5 px-3 py-2.5 bg-white rounded-xl text-sm font-medium border border-slate-200';
  return <fieldset className="space-y-3 text-xs font-semibold text-slate-600">
    <legend className="text-sm font-bold text-[#0B1736]">Class and batch</legend>
    <div className="grid sm:grid-cols-2 gap-3">
      <label>1. Class
        <select className={control} value={level} required onChange={e => { setLevel(e.target.value); setBatch(''); }}>
          <option value="">Choose class</option>
          {levels.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label>2. Target exam
        <select className={control} value={target} required onChange={e => { setTarget(e.target.value); setBatch(''); }}>
          <option value="">Choose exam</option>
          {choices.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
    </div>
    <label className="block">3. Assign batch
      <select className={control} value={batch} disabled={!target || !level} onChange={e => setBatch(e.target.value)}>
        <option value="">Unassigned</option>
        {options.map(b => <option key={b._id} value={b.batchName}>{b.batchName} · {b.studentCount || 0} {b.studentCount === 1 ? 'student' : 'students'}</option>)}
      </select>
    </label>
    {target && !batch && <p className="font-normal leading-5">
      {!options.length && 'No matching batches. Create one under Batches, or assign later. '}
      Unassigned students won’t receive new exams.
    </p>}
    {original && original !== 'Unassigned' && original !== batch &&
      <label key={original + batch} className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
        <input type="checkbox" required className="mt-0.5"/>
        <span>Confirm move from {original} to {batch || 'Unassigned'}. Access to upcoming exams will change. Past results stay available.</span>
      </label>}
  </fieldset>;
}
