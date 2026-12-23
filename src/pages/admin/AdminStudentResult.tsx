import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { StudentPerformanceReport } from '../../components/StudentPerformanceReport';

export default function AdminStudentResult() {
  const { examId, studentId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!examId || !studentId) return;
    apiFetch(`/admin/exams/${examId}/students/${studentId}/result`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [examId, studentId]);

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Building Student Performance Report...</div>;
  }

  if (!data) {
    return (
      <div className="glass-panel rounded-[28px] py-14 text-center">
        <p className="text-sm text-slate-600">Student result not available.</p>
        <button
          onClick={() => navigate('/admin/exams')}
          className="mt-4 px-5 py-2 rounded-full bg-[#0B1736] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Exams
        </button>
      </div>
    );
  }

  return <StudentPerformanceReport data={data} backPath="/admin/exams" />;
}
