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
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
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
  const initials = (user?.name || 'A')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#0B1736]">
      {/* Fixed Left Sidebar */}
      <aside className="w-[256px] shrink-0 hidden md:flex flex-col justify-between bg-[#0B1736] text-white border-r border-white/10 sticky top-0 h-screen select-none">
        <div>
          {/* Top Brand Lockup (aligned with h-16 navbar) */}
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
                {user?.schoolBranding?.tagline || 'Academic Console'}
              </div>
            </div>
          </div>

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

        {/* Bottom Staff Card & Sign Out */}
        <div className="p-3.5 border-t border-white/10 space-y-2">
          <div className="p-2.5 rounded-xl bg-white/[0.06] border border-white/10 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E5B94E] to-[#C89B3C] text-[#0B1736] font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user?.name || 'Admin'}</div>
              <div className="text-[11px] text-slate-300/80 truncate">
                {user?.adminRole || 'School Admin'}
              </div>
            </div>
          </div>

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

        <footer className="py-4 px-6 border-t border-slate-200/60 text-center text-[11px] text-slate-400">
          &copy; 2026 {brandName} · CompeteEdu Assessment Platform
        </footer>
      </div>
    </div>
  );
}
