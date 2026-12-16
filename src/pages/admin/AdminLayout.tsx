import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Database,
  Users,
  Layers,
  UserCog,
  LogOut
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const allNavItems = [
    { key: 'overview', to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { key: 'batches', to: '/admin/batches', label: 'Batches', icon: Layers },
    { key: 'students', to: '/admin/students', label: 'Students', icon: Users },
    { key: 'exams', to: '/admin/exams', label: 'Tests & schedule', icon: FileText },
    { key: 'questions', to: '/admin/questions', label: 'Question bank', icon: Database },
    { key: 'users', to: '/admin/users', label: 'User management', icon: UserCog }
  ];

  const allowed = user?.allowedMenus;
  const navItems =
    allowed && allowed.length > 0
      ? allNavItems.filter((item) => allowed.includes(item.key))
      : allNavItems;

  return (
    <div className="min-h-screen flex">
      {/* Deep Navy + Gold Academic Admin Sidebar */}
      <aside className="w-64 bg-[#132257] text-white hidden md:flex flex-col justify-between p-4 sticky top-0 h-screen shadow-xl border-r-4 border-[#F5B82E]">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2.5 mb-6">
            <CompeteEduLogo
              size={36}
              logoUrl={user?.schoolBranding?.logoUrl}
              alt={user?.schoolBranding?.displayName || 'School Logo'}
              className="shadow-md rounded-xl border border-[#F5B82E]/60"
            />
            <div className="leading-tight min-w-0">
              <div className="font-extrabold text-[#F5B82E] text-sm tracking-tight truncate">
                {user?.schoolBranding?.displayName || user?.schoolName || 'CompeteEdu'}
              </div>
              <div className="text-[11px] font-medium text-slate-200 truncate">
                {user?.schoolBranding?.tagline || 'School Admin'}
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#F5B82E] text-[#132257] shadow-sm font-bold'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-2.5">
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-xs font-bold text-white truncate">{user?.name || 'Admin'}</div>
            <div className="text-[11px] text-cyan-300 truncate">{user?.schoolName || user?.adminRole || 'School Admin'}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden bg-[#0F172A] text-white px-4 h-14 flex items-center justify-between">
          <span className="font-bold text-sm">CompeteEdu Admin</span>
          <button onClick={handleLogout} className="text-xs font-semibold text-rose-300">
            Sign out
          </button>
        </header>
        <div className="md:hidden bg-white border-b border-indigo-100 px-3 py-2 flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  isActive ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200/80 bg-white/70 py-3 px-6 text-center text-xs text-slate-500">
          &copy; 2026 {user?.schoolBranding?.displayName || user?.schoolName || 'Suguna PIP School'}. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
