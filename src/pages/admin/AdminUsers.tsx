import React, { useEffect, useState } from 'react';
import { Plus, Shield, Trash2, Check, X, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const ALL_MENUS = [
  { key: 'overview', label: 'Overview' },
  { key: 'batches', label: 'Batches' },
  { key: 'students', label: 'Students' },
  { key: 'exams', label: 'Tests & schedule' },
  { key: 'questions', label: 'Question bank' },
  { key: 'users', label: 'User management' }
];

const ROLE_PRESETS: Record<string, string[]> = {
  'Super Admin': ['overview', 'batches', 'students', 'exams', 'questions', 'users'],
  'Exam Manager': ['overview', 'batches', 'students', 'exams'],
  'Question Editor': ['overview', 'questions'],
  Proctor: ['overview', 'exams', 'students']
};

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Admin@123');
  const [adminRole, setAdminRole] = useState('Exam Manager');
  const [allowedMenus, setAllowedMenus] = useState<string[]>(ROLE_PRESETS['Exam Manager']);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const loadUsers = () => {
    apiFetch('/admin/users')
      .then((res) => setUsers(res.users || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRolePresetChange = (role: string) => {
    setAdminRole(role);
    setAllowedMenus(ROLE_PRESETS[role] || ['overview']);
  };

  const toggleCreateMenu = (key: string) => {
    setAllowedMenus((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, adminRole, allowedMenus })
      });
      setShowAdd(false);
      setName('');
      setEmail('');
      loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleUserMenu = async (u: any, menuKey: string) => {
    const current: string[] = u.allowedMenus || ALL_MENUS.map((m) => m.key);
    const nextMenus = current.includes(menuKey)
      ? current.filter((k) => k !== menuKey)
      : [...current, menuKey];

    setSavingId(u._id);
    try {
      await apiFetch(`/admin/users/${u._id}/menus`, {
        method: 'PUT',
        body: JSON.stringify({ adminRole: u.adminRole, allowedMenus: nextMenus })
      });
      setUsers((prev) =>
        prev.map((item) => (item._id === u._id ? { ...item, allowedMenus: nextMenus } : item))
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleUserRoleChange = async (u: any, nextRole: string) => {
    const nextMenus = ROLE_PRESETS[nextRole] || ['overview'];
    setSavingId(u._id);
    try {
      await apiFetch(`/admin/users/${u._id}/menus`, {
        method: 'PUT',
        body: JSON.stringify({ adminRole: nextRole, allowedMenus: nextMenus })
      });
      setUsers((prev) =>
        prev.map((item) =>
          item._id === u._id ? { ...item, adminRole: nextRole, allowedMenus: nextMenus } : item
        )
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Delete this admin/staff user?')) return;
    try {
      await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
      loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">User Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Assign roles and select which menus each user can access in CompeteEdu.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-indigo-100 rounded-2xl p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {['', ...Object.keys(ROLE_PRESETS)].map((r) => (
            <button
              key={r || 'all'}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                roleFilter === r
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
              }`}
            >
              {r || 'All Roles'}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user or email..."
            className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-48 focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading users...</div>
      ) : (
        <div className="space-y-4">
          {users
            .filter((u) => !roleFilter || (u.adminRole || 'Super Admin') === roleFilter)
            .filter(
              (u) =>
                !search ||
                u.name?.toLowerCase().includes(search.toLowerCase()) ||
                u.email?.toLowerCase().includes(search.toLowerCase())
            )
            .map((u) => {
            const userMenus: string[] = u.allowedMenus || ALL_MENUS.map((m) => m.key);
            return (
              <div key={u._id} className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-extrabold text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <select
                      value={u.adminRole || 'Super Admin'}
                      disabled={savingId === u._id}
                      onChange={(e) => handleUserRoleChange(u, e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/60 text-indigo-800 text-xs font-bold"
                    >
                      {Object.keys(ROLE_PRESETS).map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => handleDeleteUser(u._id)}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete user"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Menu Permissions
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_MENUS.map((m) => {
                      const active = userMenus.includes(m.key);
                      return (
                        <button
                          key={m.key}
                          type="button"
                          disabled={savingId === u._id}
                          onClick={() => handleToggleUserMenu(u, m.key)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">Create Staff / Admin User</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Exam Coordinator"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@competeedu.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={adminRole}
                    onChange={(e) => handleRolePresetChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
                  >
                    {Object.keys(ROLE_PRESETS).map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Select Allowed Menus</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_MENUS.map((m) => (
                    <label
                      key={m.key}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        allowedMenus.includes(m.key)
                          ? 'bg-blue-50 border-blue-300 text-blue-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={allowedMenus.includes(m.key)}
                        onChange={() => toggleCreateMenu(m.key)}
                      />
                      {m.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
