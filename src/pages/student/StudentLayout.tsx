import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutGrid, FileText, BarChart3, LogOut } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/student', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/student/tests', label: 'Exams', icon: FileText }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Crisp Sticky Top Navbar */}
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <CompeteEduLogo
                size={34}
                logoUrl={user?.schoolBranding?.logoUrl}
                alt={user?.schoolBranding?.displayName || 'School Logo'}
                className="rounded-xl shadow-xs"
              />
              <div className="leading-tight">
                <div className="font-display font-extrabold text-slate-900 text-sm tracking-tight flex items-center gap-1.5">
                  {user?.schoolBranding?.displayName || user?.schoolName || 'SPS school'}
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  {user?.schoolBranding?.tagline || 'Exam Portal'}
                </div>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`
                  }
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2.5 bg-slate-50 border border-slate-200/80 rounded-full pl-1.5 pr-3 py-1">
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                {user?.name?.charAt(0) || 'S'}
              </div>
              <div className="text-xs leading-tight">
                <div className="font-semibold text-slate-800">{user?.name}</div>
                <div className="text-[10px] font-medium text-slate-500">
                  {user?.batchName || 'JEE Track'} · {user?.rollNo}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 px-3 py-2 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 bg-white transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 pb-24 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden md:block border-t border-slate-200/80 bg-white/70 py-3 px-6 text-center text-xs text-slate-500">
        &copy; 2026 {user?.schoolBranding?.displayName || user?.schoolName || 'Suguna PIP School'}. All rights reserved.
      </footer>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 flex justify-around py-2 z-30">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-[11px] font-semibold px-3 py-1 rounded-lg ${
                isActive ? 'text-blue-600' : 'text-slate-500'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
        <NavLink
          to="/student/tests"
          className="flex flex-col items-center gap-0.5 text-[11px] font-semibold px-3 py-1 text-slate-500"
        >
          <BarChart3 className="w-5 h-5" />
          Analysis
        </NavLink>
      </nav>
    </div>
  );
}
