import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { StudentPerformanceReport } from '../../components/StudentPerformanceReport';

export default function ExamAnalysis() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    apiFetch(`/student/exams/${id}/result`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Building Performance Report...</div>;
  }

  if (!data) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-slate-600">Performance report not available.</p>
        <button onClick={() => navigate('/student')} className="mt-3 text-blue-600 text-sm font-semibold cursor-pointer">
          Back to Overview
        </button>
      </div>
    );
  }

  return <StudentPerformanceReport data={data} backPath="/student" />;
}
