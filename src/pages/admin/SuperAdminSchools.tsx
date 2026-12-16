import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, UserPlus, Users, FileText, ShieldCheck, LogOut, CheckCircle2, XCircle, X, Palette, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function SuperAdminSchools() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<any>({ schoolCount: 0, adminCount: 0, studentCount: 0, examCount: 0 });
  const [schools, setSchools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
      alert(err.message);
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
      alert(err.message);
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
      alert(err.message);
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
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex flex-col">
      {/* Top Header */}
      <header className="bg-[#0B1120] text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CompeteEduLogo size={36} className="rounded-xl shadow-md shadow-blue-500/20" />
            <div>
              <div className="font-display font-extrabold text-sm tracking-tight flex items-center gap-2">
                CompeteEdu
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Super Admin
                </span>
              </div>
              <div className="text-[11px] text-slate-400">Multi-School Platform Management</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-bold text-white">{user?.name}</div>
              <div className="text-[10px] text-slate-400">{user?.email}</div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-500/20 text-xs font-semibold text-slate-200 hover:text-rose-200 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Title & CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
              Schools &amp; Admin Provisioning
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create schools and assign dedicated Admin logins for each school.
            </p>
          </div>
          <button
            onClick={() => setShowCreateSchool(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create School
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Schools', val: overview.schoolCount, icon: Building2, color: 'text-blue-600 bg-blue-50' },
            { label: 'School Admins', val: overview.adminCount, icon: ShieldCheck, color: 'text-violet-600 bg-violet-50' },
            { label: 'Total Students', val: overview.studentCount, icon: Users, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Total Exams', val: overview.examCount, icon: FileText, color: 'text-amber-600 bg-amber-50' }
          ].map((st) => (
            <div key={st.label} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${st.color}`}>
                <st.icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">{st.label}</div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">{st.val}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Schools List */}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading schools...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {schools.map((s) => (
              <div key={s._id} className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CompeteEduLogo
                      size={42}
                      logoUrl={s.logoUrl}
                      alt={s.displayName || s.schoolName}
                      className="rounded-xl border border-slate-200"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                          {s.schoolCode}
                        </span>
                        <button
                          onClick={() => toggleSchoolStatus(s)}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                            s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {s.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {s.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                      <h2 className="font-display text-lg font-extrabold text-slate-900 mt-1.5">
                        {s.displayName || s.schoolName}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {s.tagline ? `${s.tagline} · ` : ''}
                        {[s.city, s.state].filter(Boolean).join(', ') || 'India'}
                        {s.contactEmail ? ` · ${s.contactEmail}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                    <button
                      onClick={() => openBrandingModal(s)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-violet-600" />
                      Branding
                    </button>
                    <button
                      onClick={() => setAddAdminSchool(s)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Add Admin
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200/60 rounded-xl p-3">
                  <div>
                    <div className="text-[11px] text-slate-500">Admins</div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">{s.adminCount}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Students</div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">{s.studentCount}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Exams</div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">{s.examCount}</div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-700 mb-2">School Admin Logins</div>
                  {s.admins?.length ? (
                    <div className="space-y-1.5">
                      {s.admins.map((a: any) => (
                        <div
                          key={a._id}
                          className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2"
                        >
                          <div>
                            <span className="font-semibold text-slate-900">{a.name}</span>
                            <span className="text-slate-400 ml-2 font-mono-num">{a.email}</span>
                          </div>
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                            {a.adminRole || 'Admin'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No admin login created yet for this school.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-3 px-6 text-center text-xs text-slate-500">
        &copy; 2026 Suguna PIP School. All rights reserved.
      </footer>

      {/* Create School Modal */}
      {showCreateSchool && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateSchool} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-900">Create New School</h3>
              <button type="button" onClick={() => setShowCreateSchool(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">School Code *</label>
                <input
                  type="text"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  placeholder="e.g. DPS01"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">School Name *</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Delhi Public School"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Karnataka"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">School Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="office@school.edu.in"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Initial School Admin Login (Optional)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Name</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Principal / Coordinator"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@school.edu.in"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Password</label>
                <input
                  type="text"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateSchool(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer">
                {saving ? 'Creating...' : 'Create School'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Admin Login Modal */}
      {addAdminSchool && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddAdmin} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">Add School Admin</h3>
                <p className="text-xs text-slate-500">{addAdminSchool.schoolName} ({addAdminSchool.schoolCode})</p>
              </div>
              <button type="button" onClick={() => setAddAdminSchool(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Name *</label>
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email *</label>
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="admin@school.edu.in"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
              <input
                type="text"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddAdminSchool(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Create Admin Login'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Edit Branding Modal */}
      {brandingSchool && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBranding} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">School Logo &amp; Display Name</h3>
                <p className="text-xs text-slate-500">Shown in School Admin &amp; Student portals ({brandingSchool.schoolCode})</p>
              </div>
              <button type="button" onClick={() => setBrandingSchool(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <CompeteEduLogo size={44} logoUrl={brandLogoUrl} alt={brandDisplayName || 'Preview'} className="rounded-xl" />
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 truncate">{brandDisplayName || brandingSchool.schoolName}</div>
                <div className="text-xs text-slate-500 truncate">{brandTagline || 'Portal Tagline'}</div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name *</label>
              <input
                type="text"
                value={brandDisplayName}
                onChange={(e) => setBrandDisplayName(e.target.value)}
                placeholder="e.g. Apex National Academy"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle / Tagline</label>
              <input
                type="text"
                value={brandTagline}
                onChange={(e) => setBrandTagline(e.target.value)}
                placeholder="e.g. apexacademy.in"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Logo (Upload image or paste URL)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={brandLogoUrl}
                  onChange={(e) => setBrandLogoUrl(e.target.value)}
                  placeholder="https://... or upload image"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <label className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
              {brandLogoUrl && (
                <button
                  type="button"
                  onClick={() => setBrandLogoUrl('')}
                  className="text-[11px] text-rose-600 hover:underline mt-1 cursor-pointer"
                >
                  Reset to default logo
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBrandingSchool(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Save Branding'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
