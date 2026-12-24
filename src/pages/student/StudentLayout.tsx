import React, { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, FileText, Bookmark, LogOut, ChevronRight, ChevronDown, Landmark } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';
import { PlatformFooter } from '../../components/PlatformFooter';

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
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
  useEffect(() => { setProfileOpen(false); window.scrollTo(0, 0); }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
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
  const names = (user?.name || 'Student').trim().split(/\s+/);
  const initials = (names[0][0] + (names.length > 1 ? names[names.length - 1][0] : '')).toUpperCase();
  const school = (
    <div className="flex min-w-0 items-center gap-3 text-left text-white">
      {user?.schoolBranding?.logoUrl ? (
        <CompeteEduLogo size={36} logoUrl={user.schoolBranding.logoUrl} alt="" className="object-contain" />
      ) : (
        <Landmark aria-hidden="true" size={29} strokeWidth={1.6} className="shrink-0 text-[#F0CE82]" />
      )}
      <div className="min-w-0">
        <div className="font-display text-[15px] font-bold leading-5 tracking-tight [overflow-wrap:anywhere]">{brandName}</div>
        <div className="mt-0.5 text-[11px] leading-4 text-[#C3D1E5] [overflow-wrap:anywhere]">
          {user?.schoolBranding?.tagline || 'Student Portal'}
        </div>
      </div>
    </div>
  );

  const profile = (
    <section aria-label="Student profile" className="mx-5 border-b border-white/10 py-5 text-white">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#E5B94E] text-sm font-bold text-[#0B1736]">
          {initials}
        </span>
        <div className="min-w-0">
          <div className="font-display text-[15px] font-bold leading-5 tracking-tight [overflow-wrap:anywhere]">{user?.name || 'Student'}</div>
          {user?.rollNo && <div className="mt-0.5 font-mono text-xs tracking-wide text-slate-300 [overflow-wrap:anywhere]">{user.rollNo}</div>}
        </div>
      </div>
      {(user?.classLevel || user?.batchName) && (
        <dl className="mt-4 flex gap-4 text-[13px] font-semibold leading-5">
          {user.classLevel && <div className="shrink-0">
            <dt className="text-[11px] font-medium text-slate-400">Class</dt>
            <dd>{user.classLevel.replace(/^Class\s+/i, '')}</dd>
          </div>}
          {user.batchName && <div className="min-w-0 border-l border-white/15 pl-4 first:border-0 first:pl-0">
            <dt className="text-[11px] font-medium text-slate-400">Batch</dt>
            <dd className="[overflow-wrap:anywhere]">{user.batchName}</dd>
          </div>}
        </dl>
      )}
    </section>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#0B1736]">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-white/10 bg-[#0B1736] text-white md:flex">
        <div>
          <div className="flex min-h-16 items-center border-b border-white/10 px-5 py-3">{school}</div>
          {profile}
          <div className="px-3.5 py-5">
            <div className="px-3 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</div>
            <nav aria-label="Student navigation" className="space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `h-10 flex items-center gap-3 px-3.5 rounded-xl text-[13px] font-semibold transition-colors ${
                      isActive
                        ? 'bg-white text-[#0B1736] shadow-sm'
                        : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={`size-4 shrink-0 ${isActive ? 'text-[#C89B3C]' : 'text-slate-400'}`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-3.5 border-t border-white/10 space-y-2">
          <button onClick={handleLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/15 border border-transparent hover:border-rose-400/20 transition cursor-pointer">
            <LogOut size={14} />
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

        <header className="sticky top-0 z-30 bg-[#0B1736] shadow-sm md:hidden">
          <div className="flex min-h-16 items-center justify-between gap-3 bg-[#0B1736] px-4 py-2">
            <button type="button" aria-label="Student profile" aria-expanded={profileOpen} aria-controls="mobile-profile"
              onClick={() => setProfileOpen(open => !open)} className="flex min-w-0 items-center gap-2">
              {school}
              <ChevronDown size={16} className={profileOpen ? 'shrink-0 rotate-180 text-white' : 'shrink-0 text-white'} />
            </button>
            <button onClick={handleLogout} className="flex min-h-10 shrink-0 items-center gap-1.5 text-xs font-semibold text-white">
              <LogOut size={15} /> Sign out
            </button>
          </div>
          <div id="mobile-profile" hidden={!profileOpen}>{profile}</div>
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

        <PlatformFooter className="hidden md:block py-4 px-6 border-t border-slate-200/60 text-center text-[11px] text-slate-400" />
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
