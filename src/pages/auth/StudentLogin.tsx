import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Eye, EyeOff, Sparkles, CheckCircle2, Trophy, Target, Atom, FlaskConical, Sigma } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function StudentLogin() {
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState('student@examportal.in');
  const [password, setPassword] = useState('Student@123');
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
      const res = await apiFetch('/auth/student/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password })
      });
      loginUser(res.token, res.user);
      navigate('/student');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const brandName = branding?.displayName || 'SPS school';
  const brandTagline = branding?.tagline || 'Online School Examination Portal';

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 flex flex-col justify-between">
      {/* Deep Navy + Gold Academic Header (Matches School Report Theme) */}
      <header className="bg-[#132257] text-white border-b-4 border-[#F5B82E] shadow-md">
        <div className="max-w-6xl w-full mx-auto px-6 h-18 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <CompeteEduLogo
              size={42}
              logoUrl={branding?.logoUrl}
              alt={brandName}
              className="rounded-xl border-2 border-[#F5B82E]/70 shadow-sm"
            />
            <div>
              <div className="font-display font-extrabold text-[#F5B82E] tracking-wide text-lg sm:text-xl uppercase leading-tight">
                {brandName}
              </div>
              <div className="text-[11px] font-medium text-slate-200">{brandTagline}</div>
            </div>
          </div>

          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#132257] bg-[#F5B82E] hover:bg-[#eab308] px-4 py-2 rounded-xl shadow-xs transition"
          >
            <ShieldCheck className="w-4 h-4" />
            School / Admin Login
          </Link>
        </div>
      </header>

      {/* Main 2-Column Academic Showcase + Login Card */}
      <div className="max-w-6xl w-full mx-auto px-6 my-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Navy Hero Panel */}
        <div className="lg:col-span-6 hidden lg:block">
          <div className="bg-[#132257] text-white rounded-3xl p-8 shadow-xl border border-[#1e337a] relative overflow-hidden space-y-6">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-[#F5B82E]" />

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#F5B82E]/40 text-xs font-bold text-[#F5B82E] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Scholastic Assessment Portal
            </div>

            <h1 className="font-display text-3xl xl:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Online <span className="text-[#F5B82E]">School Exams</span> Made Simple &amp; Fair
            </h1>

            <p className="text-sm text-slate-200 leading-relaxed">
              Conduct timed computer-based unit tests, term exams, and chapter assessments with instant scorecards and subject-wise performance analysis.
            </p>

            {/* Subject Pills */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white">
                <Atom className="w-3.5 h-3.5 text-[#F5B82E]" /> Science
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white">
                <FlaskConical className="w-3.5 h-3.5 text-[#F5B82E]" /> Languages
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white">
                <Sigma className="w-3.5 h-3.5 text-[#F5B82E]" /> Mathematics
              </span>
            </div>

            {/* 3 Feature Tiles */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-white/10 border border-white/10 rounded-2xl p-3.5">
                <CheckCircle2 className="w-4 h-4 text-[#F5B82E] mb-2" />
                <div className="text-xs font-bold text-white">CBT Exam Mode</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Live timer &amp; palette</div>
              </div>
              <div className="bg-white/10 border border-white/10 rounded-2xl p-3.5">
                <Trophy className="w-4 h-4 text-[#F5B82E] mb-2" />
                <div className="text-xs font-bold text-white">Scorecards</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Marks &amp; accuracy</div>
              </div>
              <div className="bg-white/10 border border-white/10 rounded-2xl p-3.5">
                <Target className="w-4 h-4 text-[#F5B82E] mb-2" />
                <div className="text-xs font-bold text-white">Subject Reports</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Topic-wise insights</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Student Login Card */}
        <div className="lg:col-span-6 max-w-md w-full mx-auto">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="bg-[#132257] px-8 py-5 border-b-4 border-[#F5B82E]">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#132257] bg-[#F5B82E] px-2.5 py-0.5 rounded-full mb-1.5">
                Student Portal
              </span>
              <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                Student Sign In
              </h2>
              <p className="text-xs text-slate-200 mt-0.5">
                Access your school mock tests, PYQs, and performance reports.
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
                    Email, Mobile or Roll No
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="student@examportal.in"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50/50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#132257]/20 focus:border-[#132257] transition"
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
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 bg-slate-50/50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#132257]/20 focus:border-[#132257] transition"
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
                  className="w-full bg-[#132257] hover:bg-[#1c327c] text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition shadow-md disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign in to Student Portal'}
                  <ArrowRight className="w-4 h-4 text-[#F5B82E]" />
                </button>
              </form>
            </div>
          </div>

          <div className="mt-4 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-600 flex items-center justify-between shadow-xs">
            <span>
              Demo: <strong className="text-[#132257] font-mono-num">student@examportal.in</strong>
            </span>
            <span>
              Pass: <strong className="text-[#132257] font-mono-num">Student@123</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 px-6 text-center text-xs text-slate-500">
        {brandName} · School Online Examination Platform
      </footer>
    </div>
  );
}
