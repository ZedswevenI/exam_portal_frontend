import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Toaster } from './components/Toast';
import StudentLayout from './pages/student/StudentLayout';
import AdminLayout from './pages/admin/AdminLayout';

const StudentLogin = lazy(() => import('./pages/auth/StudentLogin'));
const AdminLogin = lazy(() => import('./pages/auth/AdminLogin'));
const StudentHome = lazy(() => import('./pages/student/StudentHome'));
const StudentTests = lazy(() => import('./pages/student/StudentTests'));
const StudentPractice = lazy(() => import('./pages/student/StudentPractice'));
const StudentBookmarks = lazy(() => import('./pages/student/StudentBookmarks'));
const ExamPlayer = lazy(() => import('./pages/student/ExamPlayer'));
const ExamAnalysis = lazy(() => import('./pages/student/ExamAnalysis'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminExams = lazy(() => import('./pages/admin/AdminExams'));
const AdminQuestions = lazy(() => import('./pages/admin/AdminQuestions'));
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'));
const AdminBatches = lazy(() => import('./pages/admin/AdminBatches'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminStudentResult = lazy(() => import('./pages/admin/AdminStudentResult'));
const SuperAdminSchools = lazy(() => import('./pages/admin/SuperAdminSchools'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F6FB] text-sm text-slate-500">
      Loading...
    </div>
  );
}

function RequireStudent({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'super_admin') return <Navigate to="/super-admin" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role === 'super_admin') return <Navigate to="/super-admin" replace />;
  if (user.role !== 'admin') return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user || user.role !== 'super_admin') return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<StudentLogin />} />
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <RequireStudent>
                  <StudentLayout />
                </RequireStudent>
              }
            >
              <Route index element={<StudentHome />} />
              <Route path="tests" element={<StudentTests />} />
              <Route path="practice" element={<StudentPractice />} />
              <Route path="bookmarks" element={<StudentBookmarks />} />
              <Route path="analysis/:id" element={<ExamAnalysis />} />
            </Route>

            {/* Standalone CBT Exam Runner */}
            <Route
              path="/exam/:id"
              element={
                <RequireStudent>
                  <ExamPlayer />
                </RequireStudent>
              }
            />

            {/* Super Admin Portal */}
            <Route
              path="/super-admin"
              element={
                <RequireSuperAdmin>
                  <SuperAdminSchools />
                </RequireSuperAdmin>
              }
            />

            {/* Separate Admin Portal */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="batches" element={<AdminBatches />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="exams" element={<AdminExams />} />
              <Route path="exams/:examId/student-result/:studentId" element={<AdminStudentResult />} />
              <Route path="questions" element={<AdminQuestions />} />
              <Route path="users" element={<AdminUsers />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
