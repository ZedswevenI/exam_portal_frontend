import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function AdminLogin() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('admin@examportal.in');
  const [password, setPassword] = useState('Admin@123');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [branding, setBranding] = useState<any>(null);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const code = searchParams.get('school') || '';
    apiFetch(`/auth/branding${code ? `?schoolCode=${encodeURIComponent(code)}` : ''}`)
      .then((res) => setBranding(res.branding || null))
      .catch(() => {});
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      loginUser(res.token, res.user);
      navigate(res.user?.role === 'super_admin' ? '/super-admin' : '/admin');
    } catch (err: any) {
      setError(err.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  const brandName = branding?.displayName || 'CompeteEdu';
  const brandTagline = branding?.tagline || 'School & Super Admin Console';

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 flex flex-col justify-between">
      {/* Deep Navy + Gold Academic Header */}
      <header className="bg-[#132257] text-white border-b-4 border-[#F5B82E] shadow-md">
        <div className="max-w-5xl w-full mx-auto px-6 h-18 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <CompeteEduLogo
              size={42}
              logoUrl={branding?.logoUrl}
              alt={brandName}
              className="rounded-xl border-2 border-[#F5B82E]/70 shadow-sm"
            />
            <div>
              <div className="font-display font-extrabold text-[#F5B82E] tracking-wide text-lg uppercase leading-tight">
                {brandName}
              </div>
              <div className="text-[11px] font-medium text-slate-200">{brandTagline}</div>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-2 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5B82E]" />
            Student Portal
          </Link>
        </div>
      </header>

      {/* Centered School / Super Admin Login Card */}
      <div className="max-w-md w-full mx-auto px-4 my-8">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-[#132257] px-8 py-6 border-b-4 border-[#F5B82E]">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#132257] bg-[#F5B82E] px-2.5 py-0.5 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Administrator Access
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
              School &amp; Admin Sign In
            </h1>
            <p className="text-xs text-slate-200 mt-1">
              Manage schools, import students &amp; questions, monitor live tests, and publish results.
            </p>
          </div>

          <div className="p-8">
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                  Admin Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/60 border border-slate-300 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#132257]/20 focus:border-[#132257] transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50/60 border border-slate-300 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#132257]/20 focus:border-[#132257] transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#132257] cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#132257] hover:bg-[#1c327c] text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Access Admin Console'}
                <ArrowRight className="w-4 h-4 text-[#F5B82E]" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-4 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-600 space-y-1.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span>
              School Admin: <strong className="text-[#132257] font-mono-num">admin@examportal.in</strong>
            </span>
            <span>
              Pass: <strong className="text-[#132257] font-mono-num">Admin@123</strong>
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-1.5">
            <span>
              Super Admin: <strong className="text-[#132257] font-mono-num">superadmin@examportal.in</strong>
            </span>
            <span>
              Pass: <strong className="text-[#132257] font-mono-num">SuperAdmin@123</strong>
            </span>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white py-3 px-6 text-center text-xs text-slate-500">
        {brandName} · School Exam Administration
      </footer>
    </div>
  );
}
