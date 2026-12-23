import React, { useEffect, useState } from 'react';
import { Plus, Shield, Trash2, Check, X, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { notify } from '../../components/Toast';
import { ConfirmDialog } from '../../components/ConfirmDialog';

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
  'Question Editor': ['overview', 'questions']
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
  const [deleteTarget, setDeleteTarget] = useState<any>(null);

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
      notify.error(err.message);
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
      notify.error(err.message);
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
      notify.error(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
      notify.success('Staff user deleted');
      loadUsers();
    } catch (err: any) {
      notify.error(err.message);
    }
  };

  const filteredUsers = users
    .filter((u) => !roleFilter || (u.adminRole || 'Super Admin') === roleFilter)
    .filter(
      (u) =>
        !search ||
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
            User Management
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Assign staff roles and granular menu permissions.
          </p>
        </div>

        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus className="w-4 h-4 text-[#E5B94E]" />
          Add Staff User
        </button>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['', ...Object.keys(ROLE_PRESETS)].map((r) => (
            <button
              key={r || 'all'}
              onClick={() => setRoleFilter(r)}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                roleFilter === r
                  ? 'bg-[#0B1736] text-white shadow-xs'
                  : 'bg-[#F5F7FB] text-slate-600 hover:bg-[#EEF3FA] hover:text-[#0B1736]'
              }`}
            >
              {r || 'All Roles'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user or email..."
            className="h-9 pl-9 pr-4 rounded-full border border-slate-200/80 bg-white text-xs text-[#0B1736] placeholder:text-slate-400 w-52 focus:outline-none transition"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading users...</div>
      ) : (
        <div className="space-y-4">
          {filteredUsers.map((u) => {
            const userMenus: string[] = u.allowedMenus || ALL_MENUS.map((m) => m.key);
            return (
              <div key={u._id} className="glass-panel rounded-2xl p-6 space-y-4 hover:bg-white/95 transition">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-[#0B1736] text-[#E5B94E] font-bold flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-[#0B1736] text-base">{u.name}</div>
                      <div className="text-xs text-slate-400 font-mono-num">{u.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={u.adminRole || 'Super Admin'}
                      disabled={savingId === u._id}
                      onChange={(e) => handleUserRoleChange(u, e.target.value)}
                      className="px-4 py-2 rounded-full bg-[#EEF3FA] text-[#0B1736] text-xs font-semibold focus:outline-none"
                    >
                      {Object.keys(ROLE_PRESETS).map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => setDeleteTarget(u)}
                      className="p-2 rounded-full bg-[#F5F7FB] hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Delete user"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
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
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                            active
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-[#F5F7FB] text-slate-400 hover:bg-[#EEF3FA] hover:text-slate-600'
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
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-modal rounded-[28px] max-w-md w-full p-7">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif-display text-xl font-semibold text-[#0B1736]">
                Create Staff / Admin User
              </h2>
              <button
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Exam Coordinator"
                  className="pill-input w-full px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@school.edu"
                  className="pill-input w-full px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pill-input w-full px-4 py-2.5 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role</label>
                  <select
                    value={adminRole}
                    onChange={(e) => handleRolePresetChange(e.target.value)}
                    className="pill-input w-full px-4 py-2.5 text-xs font-semibold"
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
                <label className="block text-xs font-semibold text-slate-600 mb-2">Allowed Menus</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_MENUS.map((m) => (
                    <label
                      key={m.key}
                      className={`flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-semibold cursor-pointer transition ${
                        allowedMenus.includes(m.key)
                          ? 'bg-[#EEF3FA] text-[#0B1736]'
                          : 'bg-[#F8FAFD] text-slate-500'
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
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete Staff User "${deleteTarget?.name}"?`}
        description="This staff account will immediately lose access to the Admin Console."
        confirmLabel="Delete User"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget._id;
          setDeleteTarget(null);
          await handleDeleteUser(id);
        }}
      />
    </div>
  );
}
