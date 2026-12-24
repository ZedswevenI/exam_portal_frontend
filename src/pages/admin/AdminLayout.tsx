import React, { Suspense } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Database,
  Users,
  Layers,
  UserCog,
  LogOut,
  Landmark,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';
import { PlatformFooter } from '../../components/PlatformFooter';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [profileOpen, setProfileOpen] = React.useState(false);
  React.useEffect(() => { setProfileOpen(false); }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const allNavItems = [
    { key: 'overview', to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { key: 'batches', to: '/admin/batches', label: 'Batches', icon: Layers },
    { key: 'students', to: '/admin/students', label: 'Students', icon: Users },
    { key: 'exams', to: '/admin/exams', label: 'Tests & Schedule', icon: FileText },
    { key: 'questions', to: '/admin/questions', label: 'Question Bank', icon: Database },
    { key: 'users', to: '/admin/users', label: 'User Management', icon: UserCog }
  ];

  const allowed = user?.allowedMenus;
  const navItems =
    allowed && allowed.length > 0
      ? allNavItems.filter((item) => allowed.includes(item.key))
      : allNavItems;

  const currentNav =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || navItems[0];

  const brandName = user?.schoolBranding?.displayName || user?.schoolName || 'CompeteEdu';
  const names = (user?.name || 'Admin').trim().split(/\s+/);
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
          {user?.schoolBranding?.tagline || 'Admin Portal'}
        </div>
      </div>
    </div>
  );

  const profile = (
    <section aria-label="Admin profile" className="mx-5 border-b border-white/10 py-5 text-white">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#E5B94E] text-sm font-bold text-[#0B1736]">
          {initials}
        </span>
        <div className="min-w-0">
          <div className="font-display text-[15px] font-bold leading-5 tracking-tight [overflow-wrap:anywhere]">{user?.name || 'Admin'}</div>
          <div className="mt-0.5 text-xs text-slate-300 [overflow-wrap:anywhere]">{user?.adminRole || 'School Admin'}</div>
        </div>
      </div>
    </section>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#0B1736]">
      {/* Fixed Left Sidebar */}
      <aside className="w-[256px] shrink-0 hidden md:flex flex-col justify-between bg-[#0B1736] text-white border-r border-white/10 sticky top-0 h-dvh overflow-y-auto">
        <div>
          <div className="flex min-h-16 items-center border-b border-white/10 px-5 py-3">{school}</div>
          {profile}

          {/* Navigation Links */}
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
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-3.5 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/15 border border-transparent hover:border-rose-400/20 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area with Sticky Top Navbar */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Sticky Glass Navbar */}
        <header className="hidden md:flex sticky top-0 z-20 h-16 px-8 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>{brandName}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-[#0B1736]">{currentNav?.label || 'Overview'}</span>
          </div>

          <div className="flex items-center gap-3">
            {user?.schoolBranding?.schoolCode && (
              <span className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                {user.schoolBranding.schoolCode}
              </span>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5F7FB] border border-slate-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-[#0B1736]">{user?.name || 'Admin'}</span>
              <span className="text-[11px] text-slate-400">· {user?.adminRole || 'Admin'}</span>
            </div>
          </div>
        </header>

        <header className="sticky top-0 z-30 bg-[#0B1736] shadow-sm md:hidden">
          <div className="flex min-h-16 items-center justify-between gap-3 bg-[#0B1736] px-4 py-2">
            <button type="button" aria-label="Admin profile" aria-expanded={profileOpen} aria-controls="mobile-profile"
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

        {/* Mobile Horizontal Nav */}
        <div className="md:hidden bg-white/80 backdrop-blur-md border-b border-slate-200/70 px-3 py-2 flex gap-1.5 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  isActive ? 'bg-[#0B1736] text-white' : 'text-slate-600 hover:bg-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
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

        <PlatformFooter className="py-4 px-6 border-t border-slate-200/60 text-center text-[11px] text-slate-400" />
      </div>
    </div>
  );
}
