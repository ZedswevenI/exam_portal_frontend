import { usePages } from '../../components/Pagination';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  LogOut,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { notify } from '../../components/Toast';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';
import { PlatformFooter } from '../../components/PlatformFooter';

export default function SuperAdminSchools() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<any>({ schoolCount: 0, adminCount: 0, studentCount: 0, examCount: 0 });
  const [schools, setSchools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Create School Modal
  const [showCreateSchool, setShowCreateSchool] = useState(false);
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('Admin@123');
  const [saving, setSaving] = useState(false);

  // Add Admin Modal
  const [addAdminSchool, setAddAdminSchool] = useState<any>(null);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('Admin@123');

  // Edit Branding Modal
  const [brandingSchool, setBrandingSchool] = useState<any>(null);
  const [brandDisplayName, setBrandDisplayName] = useState('');
  const [brandTagline, setBrandTagline] = useState('');
  const [brandLogoUrl, setBrandLogoUrl] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([apiFetch('/super-admin/overview'), apiFetch('/super-admin/schools')])
      .then(([ov, sc]) => {
        setOverview(ov);
        setSchools(sc.schools || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/super-admin/schools', {
        method: 'POST',
        body: JSON.stringify({
          schoolCode,
          schoolName,
          city,
          state: stateName,
          contactEmail,
          adminName,
          adminEmail,
          adminPassword
        })
      });
      setShowCreateSchool(false);
      setSchoolCode('');
      setSchoolName('');
      setCity('');
      setStateName('');
      setContactEmail('');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('Admin@123');
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addAdminSchool) return;
    setSaving(true);
    try {
      await apiFetch(`/super-admin/schools/${addAdminSchool._id}/admins`, {
        method: 'POST',
        body: JSON.stringify({
          name: newAdminName,
          email: newAdminEmail,
          password: newAdminPassword
        })
      });
      setAddAdminSchool(null);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('Admin@123');
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleSchoolStatus = async (s: any) => {
    try {
      await apiFetch(`/super-admin/schools/${s._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !s.isActive })
      });
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    }
  };

  const openBrandingModal = (s: any) => {
    setBrandingSchool(s);
    setBrandDisplayName(s.displayName || s.schoolName || '');
    setBrandTagline(s.tagline || '');
    setBrandLogoUrl(s.logoUrl || '');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBrandLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandingSchool) return;
    setSaving(true);
    try {
      await apiFetch(`/super-admin/schools/${brandingSchool._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          displayName: brandDisplayName,
          tagline: brandTagline,
          logoUrl: brandLogoUrl
        })
      });
      setBrandingSchool(null);
      loadData();
    } catch (err: any) {
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const filteredSchools = schools.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.displayName || s.schoolName || '').toLowerCase().includes(q) ||
      (s.schoolCode || '').toLowerCase().includes(q) ||
      (s.city || '').toLowerCase().includes(q)
    );
  });

  const inputCls =
    'w-full px-4 py-2.5 rounded-full bg-[#EEF3FA] text-sm text-[#0B1736] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#3B82F6]/10 transition';

  const pager = usePages(filteredSchools, 'schools', [searchQuery], 6);

  const [profileOpen, setProfileOpen] = useState(false);
  const name = user?.name?.trim() || 'Super Admin';
  const names = name.split(/\s+/);
  const initials = (names[0][0] + (names.length > 1 ? names[names.length - 1][0] : '')).toUpperCase();
  const brand = (
    <div className="flex items-center gap-3 text-left">
      <CompeteEduLogo size={36} className="rounded-lg" alt="" />
      <div>
        <div className="font-display text-[15px] font-bold leading-5 tracking-tight">CompeteEdu</div>
        <div className="mt-0.5 text-[11px] leading-4 text-[#C3D1E5]">Super Admin</div>
      </div>
    </div>
  );
  const profile = (
    <section aria-label="Super admin profile" className="mx-5 flex items-center gap-3 border-b border-white/10 py-5">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#E5B94E] text-sm font-bold text-[#0B1736]">
        {initials}
      </span>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="font-display text-[15px] font-bold leading-5 tracking-tight">{name}</div>
        <div className="mt-0.5 text-xs text-slate-300">{user?.email}</div>
      </div>
    </section>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#0B1736]">
      <aside className="hidden md:flex sticky top-0 h-dvh w-64 flex-col justify-between shrink-0 overflow-y-auto border-r border-white/10 bg-[#0B1736] text-white">
        <div>
          <div className="flex min-h-16 items-center border-b border-white/10 px-5 py-3">{brand}</div>
          {profile}
          <nav aria-label="Super admin navigation" className="px-3.5 py-5">
            <div className="px-3 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</div>
            <a href="#schools" aria-current="page" className="h-10 flex items-center gap-3 px-3.5 rounded-xl text-[13px] font-semibold bg-white text-[#0B1736] shadow-sm">
              <Building2 className="size-4 text-[#C89B3C]" /> Schools
            </a>
          </nav>
        </div>
        <div className="p-3.5 border-t border-white/10">
          <button onClick={handleLogout} className="w-full h-9 flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/15 cursor-pointer">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden md:flex sticky top-0 z-20 h-16 px-8 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 items-center gap-2 text-xs font-medium text-slate-500">
          CompeteEdu <ChevronRight className="size-3.5 text-slate-400" />
          <span className="font-semibold text-[#0B1736]">Schools</span>
        </header>
        <header className="sticky top-0 z-30 bg-[#0B1736] text-white shadow-sm md:hidden">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2">
            <button type="button" aria-label="Super admin profile" aria-expanded={profileOpen} aria-controls="mobile-profile"
              onClick={() => setProfileOpen(open => !open)} className="flex items-center gap-2">
              {brand}
              <ChevronDown size={16} className={profileOpen ? 'rotate-180' : ''} />
            </button>
            <button onClick={handleLogout} className="flex min-h-10 items-center gap-1.5 text-xs font-semibold">
              <LogOut size={15} /> Sign out
            </button>
          </div>
          <div id="mobile-profile" hidden={!profileOpen}>{profile}</div>
        </header>
        <main id="schools" className="scroll-mt-16 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Editorial Title & Controls */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-serif-display text-[26px] font-semibold text-[#0B1736] tracking-tight leading-tight">
                Schools &amp; Provisioning
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage partner institutions, branding, and administrator access.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search schools..."
                  className="pl-9 pr-4 py-2.5 rounded-full bg-white/85 backdrop-blur-md border border-white/90 text-xs text-[#0B1736] placeholder:text-slate-400 w-48 sm:w-56 shadow-2xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1736]/10 transition"
                />
              </div>

              <button
                onClick={() => setShowCreateSchool(true)}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] hover:brightness-110 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-[#0B1736]/20 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E5B94E]" />
                Create School
              </button>
            </div>
          </div>

          {/* Unified Frosted Glass Metrics Bar */}
          <div className="rounded-[26px] bg-white/80 backdrop-blur-xl border border-white/90 shadow-[0_14px_40px_-16px_rgba(11,23,54,0.09)] grid grid-cols-2 min-[1140px]:grid-cols-4 divide-y min-[1140px]:divide-y-0 min-[1140px]:divide-x divide-slate-200/70">
            {[
              { label: 'Total Schools', val: overview.schoolCount, icon: Building2, iconCls: 'bg-[#EEF3FA] text-[#0B1736]' },
              { label: 'School Admins', val: overview.adminCount, icon: ShieldCheck, iconCls: 'bg-indigo-50 text-indigo-700' },
              { label: 'Total Students', val: overview.studentCount, icon: Users, iconCls: 'bg-emerald-50 text-emerald-700' },
              { label: 'Total Exams', val: overview.examCount, icon: FileText, iconCls: 'bg-amber-50 text-[#9A7222]' }
            ].map((st) => (
              <div key={st.label} className="p-5 sm:p-6 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">{st.label}</div>
                  <div className="font-mono-num text-2xl sm:text-[28px] font-bold text-[#0B1736] mt-1">
                    {st.val}
                  </div>
                </div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${st.iconCls}`}>
                  <st.icon className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>

          {/* Schools Grid */}
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">Loading schools...</div>
          ) : !filteredSchools.length ? (
            <p className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">
              {schools.length ? 'No schools match your search.' : 'No schools have been added yet.'}
            </p>
          ) : (
            <>
            <div className="grid grid-cols-1 min-[1140px]:grid-cols-2 gap-6">
              {pager.rows.map((s) => (
                <div
                  key={s._id}
                  className="rounded-[28px] bg-white/85 backdrop-blur-xl border border-white/95 p-6 sm:p-7 shadow-[0_18px_44px_-18px_rgba(11,23,54,0.1)] hover:bg-white transition space-y-5"
                >
                  {/* School Identity Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <CompeteEduLogo
                        size={48}
                        logoUrl={s.logoUrl}
                        alt={s.displayName || s.schoolName}
                        className="rounded-2xl border border-slate-200/80 shadow-2xs"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EEF3FA] text-[#0B1736]">
                            {s.schoolCode}
                          </span>
                          <button
                            onClick={() => toggleSchoolStatus(s)}
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                              s.isActive
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {s.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {s.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </div>
                        <h2 className="font-serif-display text-xl font-semibold text-[#0B1736] mt-1.5 truncate">
                          {s.displayName || s.schoolName}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {[s.tagline, [s.city, s.state].filter(Boolean).join(', '), s.contactEmail]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                      <button
                        onClick={() => openBrandingModal(s)}
                        className="px-3.5 py-1.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-[#0B1736] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Palette className="w-3.5 h-3.5 text-[#C89B3C]" />
                        Branding
                      </button>
                      <button
                        onClick={() => setAddAdminSchool(s)}
                        className="px-3.5 py-1.5 rounded-full bg-[#0B1736] hover:bg-[#152A62] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#E5B94E]" />
                        Add Admin
                      </button>
                    </div>
                  </div>

                  {/* Inline Stats Pill Row */}
                  <div className="grid grid-cols-3 gap-2.5 bg-[#F4F7FC] rounded-2xl p-3 text-center">
                    <div>
                      <div className="text-[11px] font-medium text-slate-500">Admins</div>
                      <div className="font-mono-num text-base font-bold text-[#0B1736] mt-0.5">{s.adminCount}</div>
                    </div>
                    <div className="border-x border-slate-200/70">
                      <div className="text-[11px] font-medium text-slate-500">Students</div>
                      <div className="font-mono-num text-base font-bold text-[#0B1736] mt-0.5">{s.studentCount}</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-500">Exams</div>
                      <div className="font-mono-num text-base font-bold text-[#0B1736] mt-0.5">{s.examCount}</div>
                    </div>
                  </div>

                  {/* School Admin Logins */}
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-2.5">School Admin Logins</div>
                    {s.admins?.length ? (
                      <div className="space-y-2">
                        {s.admins.map((a: any) => (
                          <div
                            key={a._id}
                            className="flex items-center justify-between gap-2 text-xs bg-[#F8FAFD] rounded-2xl px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 h-7 rounded-full bg-[#0B1736] text-[#E5B94E] font-bold text-[11px] flex items-center justify-center shrink-0">
                                {(a.name || 'A').slice(0, 1).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <span className="font-semibold text-[#0B1736]">{a.name}</span>
                                <span className="text-slate-400 ml-2 font-mono-num truncate">{a.email}</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-[#0B1736] bg-[#EEF3FA] px-2.5 py-1 rounded-full shrink-0">
                              {a.adminRole || 'School Admin'}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No admin login created yet.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {pager.controls}
            </>
          )}
        </main>

        <PlatformFooter className="py-4 px-6 text-center text-[11px] text-slate-400" />
      </div>

      {/* Create School Modal */}
      {showCreateSchool && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSchool}
            className="bg-white/95 backdrop-blur-2xl rounded-[28px] max-w-lg w-full p-7 shadow-[0_28px_80px_-20px_rgba(11,23,54,0.3)] border border-white space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-semibold text-[#0B1736]">Create New School</h3>
              <button
                type="button"
                onClick={() => setShowCreateSchool(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">School Code *</label>
                <input
                  type="text"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  placeholder="e.g. DPS01"
                  className={`${inputCls} uppercase font-mono-num`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">School Name *</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Delhi Public School"
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Karnataka"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">School Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="office@school.edu.in"
                className={inputCls}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#9A7222]">
                Initial School Admin Login (Optional)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Admin Name</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Principal / Coordinator"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Admin Email</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@school.edu.in"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Admin Password</label>
                <input
                  type="text"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateSchool(false)}
                className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer"
              >
                {saving ? 'Creating...' : 'Create School'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Admin Login Modal */}
      {addAdminSchool && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddAdmin}
            className="bg-white/95 backdrop-blur-2xl rounded-[28px] max-w-md w-full p-7 shadow-[0_28px_80px_-20px_rgba(11,23,54,0.3)] border border-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[#0B1736]">Add School Admin</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {addAdminSchool.schoolName} ({addAdminSchool.schoolCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAdminSchool(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Admin Name *</label>
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Admin Email *</label>
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="admin@school.edu.in"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password *</label>
              <input
                type="text"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                className={inputCls}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddAdminSchool(null)}
                className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer"
              >
                {saving ? 'Saving...' : 'Create Admin Login'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Branding Modal */}
      {brandingSchool && (
        <div className="fixed inset-0 bg-[#0B1736]/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBranding}
            className="bg-white/95 backdrop-blur-2xl rounded-[28px] max-w-md w-full p-7 shadow-[0_28px_80px_-20px_rgba(11,23,54,0.3)] border border-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[#0B1736]">School Branding</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shown in School Admin &amp; Student portals ({brandingSchool.schoolCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrandingSchool(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#0B1736] hover:bg-[#EEF3FA] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 bg-[#F4F7FC] rounded-2xl p-3.5">
              <CompeteEduLogo size={44} logoUrl={brandLogoUrl} alt={brandDisplayName || 'Preview'} className="rounded-xl" />
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#0B1736] truncate">{brandDisplayName || brandingSchool.schoolName}</div>
                <div className="text-xs text-slate-500 truncate">{brandTagline || 'Portal Tagline'}</div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Display Name *</label>
              <input
                type="text"
                value={brandDisplayName}
                onChange={(e) => setBrandDisplayName(e.target.value)}
                placeholder="e.g. Apex National Academy"
                className={inputCls}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Subtitle / Tagline</label>
              <input
                type="text"
                value={brandTagline}
                onChange={(e) => setBrandTagline(e.target.value)}
                placeholder="e.g. apexacademy.in"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Logo (Upload image or paste URL)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={brandLogoUrl}
                  onChange={(e) => setBrandLogoUrl(e.target.value)}
                  placeholder="https://... or upload image"
                  className="flex-1 px-4 py-2.5 rounded-full bg-[#EEF3FA] text-xs text-[#0B1736] focus:bg-white focus:outline-none"
                />
                <label className="px-4 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
              {brandLogoUrl && (
                <button
                  type="button"
                  onClick={() => setBrandLogoUrl('')}
                  className="text-[11px] text-rose-600 hover:underline mt-1.5 ml-2 cursor-pointer"
                >
                  Reset to default logo
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBrandingSchool(null)}
                className="px-5 py-2.5 rounded-full bg-[#F5F7FB] hover:bg-[#EBF0F8] text-xs font-semibold text-[#0B1736] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0B1736] via-[#152A62] to-[#1E3A8A] text-white text-xs font-semibold shadow-md cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Branding'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
