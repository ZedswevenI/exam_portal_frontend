import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AtSign,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';
import { PlatformFooter } from '../../components/PlatformFooter';
import { usePrivateLogin } from './usePrivateLogin';

export default function AdminLogin() {
  const [searchParams] = useSearchParams();
  const login = usePrivateLogin();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [branding, setBranding] = useState<any>(null);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const activeSchoolCode = searchParams.get('school') || '';

  useEffect(() => {
    if (activeSchoolCode) {
      apiFetch(`/auth/branding?schoolCode=${encodeURIComponent(activeSchoolCode)}`)
        .then((res) => setBranding(res.branding || null))
        .catch(() => setBranding(null));
    } else {
      setBranding(null);
    }
  }, [activeSchoolCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (login.blockAutofill()) {
      setError('Enter your sign-in details to continue.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: login.identifier, password: login.password })
      });
      loginUser(res.token, res.user);
      login.clear();
      navigate(res.user?.role === 'super_admin' ? '/super-admin' : '/admin', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  const brandName = branding?.displayName || 'CompeteEdu';

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#F3F6FB] text-[#0B1736]"
      style={{
        backgroundImage:
          'radial-gradient(at 15% 15%, rgba(16, 185, 129, 0.07) 0px, transparent 50%), radial-gradient(at 85% 85%, rgba(59, 130, 246, 0.09) 0px, transparent 50%)'
      }}
    >
      <div className="w-full max-w-[960px] bg-white rounded-[32px] shadow-[0_24px_80px_-20px_rgba(11,23,54,0.14)] p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* LEFT PANEL */}
        <div className="lg:col-span-6 flex flex-col justify-between px-5 py-6 sm:px-9 sm:py-8">
          {/* Prominent Student / Admin Toggle */}
          <div className="flex items-center justify-center sm:justify-start">
            <div
              role="tablist"
              aria-label="Portal Switcher"
              className="inline-grid grid-cols-2 p-1 rounded-full bg-[#EEF3FA] border border-[#DCE5F2] shadow-2xs"
            >
              <Link
                role="tab"
                aria-selected="false"
                to={activeSchoolCode ? `/login?school=${encodeURIComponent(activeSchoolCode)}` : '/login'}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-slate-600 hover:text-[#0B1736] text-xs font-semibold transition"
              >
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                Student
              </Link>
              <span
                role="tab"
                aria-selected="true"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#090F24] text-white text-xs font-semibold shadow-sm"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#E5B94E]" />
                Admin
              </span>
            </div>
          </div>

          {/* Center Form */}
          <div className="my-10 max-w-[340px] w-full mx-auto">
            <div className="mb-7">
              <h1 className="font-serif-display text-2xl sm:text-[28px] font-semibold text-[#0B1736] tracking-tight leading-[1.18]">
                School Exam Control &amp; Administration
              </h1>
              <p className="text-sm text-slate-400 mt-2">
                Sign in to manage tests and results.
              </p>
            </div>

            {error && (
              <div className="mb-4 px-4 py-2.5 rounded-2xl bg-rose-50 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form ref={login.formRef} autoComplete="off" onSubmit={handleSubmit}
              onAnimationStart={login.onAutofill} className="private-login space-y-4">
              <div className="relative">
                <input
                  type="email"
                  autoComplete="off"
                  value={login.identifier}
                  onChange={login.changeIdentifier}
                  placeholder="Admin Email"
                  aria-label="Admin Email"
                  className="w-full pl-5 pr-11 py-3.5 rounded-full bg-[#EEF3FA] text-sm text-[#0B1736] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#3B82F6]/10 transition"
                  required
                />
                <AtSign className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <input
                  type={login.showPassword ? 'text' : 'password'}
                  autoComplete="off"
                  value={login.password}
                  onChange={login.changePassword}
                  placeholder="Password"
                  aria-label="Password"
                  className="w-full pl-5 pr-11 py-3.5 rounded-full bg-[#EEF3FA] text-sm text-[#0B1736] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#3B82F6]/10 transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => login.setShowPassword(!login.showPassword)}
                  aria-label={login.showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1736] transition cursor-pointer"
                >
                  {login.showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 rounded-full py-3.5 px-6 font-semibold text-sm text-white bg-gradient-to-r from-[#090F24] via-[#13224F] to-[#1B3373] hover:brightness-110 shadow-lg shadow-[#090F24]/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Log In'}
              </button>
            </form>
          </div>

          <PlatformFooter className="text-[11px] text-slate-400" />
        </div>

        {/* RIGHT PANEL */}
        <div className="lg:col-span-6 relative rounded-[24px] overflow-hidden bg-gradient-to-b from-[#EEF2FF] to-[#F8FAFC] min-h-[380px] sm:min-h-[460px] lg:min-h-[540px]">
          <img
            src="/images/admin-hero-3d.jpg"
            alt={brandName}
            className="w-full h-full object-cover object-top"
          />

          {/* Top-left Brand Pill */}
          <div className="absolute top-4 left-4 pointer-events-none">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-md shadow-xs">
              <CompeteEduLogo
                size={24}
                logoUrl={branding?.logoUrl}
                alt={brandName}
                className="rounded-full"
              />
              <span className="font-display font-bold text-xs text-[#0B1736]">{brandName}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
