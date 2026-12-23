import React, { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, FileText, Bookmark, LogOut, ChevronRight } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/student', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/student/tests', label: 'Mock Exams', icon: FileText, end: false },
    { to: '/student/bookmarks', label: 'Bookmarked Questions', icon: Bookmark, end: false }
  ];

  const currentTitle = location.pathname.startsWith('/student/analysis')
    ? 'Performance Report'
    : location.pathname.startsWith('/student/bookmarks')
    ? 'Bookmarked Questions'
    : location.pathname.startsWith('/student/tests')
    ? 'Mock Exams'
    : 'Overview';

  const brandName = user?.schoolBranding?.displayName || user?.schoolName || 'CompeteEdu';
  const initials = (user?.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#0B1736]">
      {/* Fixed Left Sidebar (suguna_exam_web shell structure, Oxford Sapphire theme) */}
      <aside className="w-[256px] shrink-0 hidden md:flex flex-col justify-between bg-[#0B1736] text-white border-r border-white/10 sticky top-0 h-screen select-none">
        <div>
          {/* Top Brand Lockup */}
          <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
            <div className="p-0.5 rounded-xl bg-gradient-to-br from-[#E5B94E]/80 to-[#C89B3C]/20 shrink-0">
              <CompeteEduLogo
                size={32}
                logoUrl={user?.schoolBranding?.logoUrl}
                alt={brandName}
                className="rounded-[10px]"
              />
            </div>
            <div className="leading-tight min-w-0">
              <div className="font-display font-bold text-white text-sm tracking-tight truncate">
                {brandName}
              </div>
              <div className="text-[11px] text-[#E5B94E]/90 truncate">
                {user?.schoolBranding?.tagline || 'Student Portal'}
              </div>
            </div>
          </div>

          {/* Student Profile Card */}
          <div className="px-3.5 pt-4">
            <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#E5B94E] to-[#C89B3C] text-[#0B1736] font-bold text-xs flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{user?.name || 'Student'}</div>
                  <div className="font-mono-num text-[11px] text-slate-300/80 truncate">
                    {user?.rollNo || '—'}
                  </div>
                </div>
              </div>
              {(user?.batchName || user?.classLevel) && (
                <div className="flex flex-wrap gap-1.5">
                  {user?.batchName && (
                    <span className="font-mono-num text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/10 text-[#E5B94E]">
                      {user.batchName}
                    </span>
                  )}
                  {user?.classLevel && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                      {user.classLevel}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Workspace Navigation */}
          <div className="px-3.5 py-5">
            <div className="px-3 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Workspace
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `h-10 flex items-center gap-3 px-3.5 rounded-xl text-[13px] font-semibold transition-all ${
                      isActive
                        ? 'bg-white text-[#0B1736] shadow-sm'
                        : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C89B3C]' : 'text-slate-400'}`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom Sign Out & Version */}
        <div className="p-3.5 border-t border-white/10 space-y-2">
          <button
            onClick={handleLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/15 border border-transparent hover:border-rose-400/20 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
          <div className="flex items-center justify-between px-2 text-[10px] text-slate-400">
            <span>CompeteEdu Portal</span>
            <span className="font-mono-num">v2.0</span>
          </div>
        </div>
      </aside>

      {/* Main Area with Sticky Glass Top Navbar */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Sticky Top Navbar */}
        <header className="hidden md:flex sticky top-0 z-20 h-16 px-8 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>{brandName}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-[#0B1736]">{currentTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            {user?.schoolBranding?.schoolCode && (
              <span className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                {user.schoolBranding.schoolCode}
              </span>
            )}
            <span className={online ? "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700" : "text-sm font-semibold text-rose-700"}>
              {online && <span className="size-1.5 rounded-full bg-emerald-500" />}
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 bg-[#0B1736] text-white px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <CompeteEduLogo
              size={28}
              logoUrl={user?.schoolBranding?.logoUrl}
              alt={brandName}
              className="rounded-lg"
            />
            <span className="font-display font-bold text-sm truncate">{brandName}</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs font-semibold text-rose-200 bg-rose-500/15 px-3 py-1.5 rounded-full"
          >
            Sign out
          </button>
        </header>

        {!online && <p role="alert" className="bg-amber-100 p-3 text-center text-sm">Offline. Reconnect to refresh your exam data.</p>}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 md:pb-8">
          <Suspense
            fallback={
              <div className="space-y-4 animate-pulse">
                <div className="h-8 w-48 bg-white/70 rounded-xl" />
                <div className="glass-panel rounded-2xl h-64" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        <footer className="hidden md:block py-4 px-6 border-t border-slate-200/60 text-center text-[11px] text-slate-400">
          &copy; 2026 {brandName} · CompeteEdu Assessment Platform
        </footer>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 flex justify-around py-2 z-30">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-[11px] font-semibold px-3 py-1 rounded-lg ${
                isActive ? 'text-blue-800 bg-blue-50' : 'text-slate-500'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.to.endsWith('/bookmarks') ? 'Bookmarks' : item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
