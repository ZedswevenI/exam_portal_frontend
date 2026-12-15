import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Check, ArrowRight } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CompeteEduLogo } from '../../components/CompeteEduLogo';

export default function StudentSignup() {
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [classLevel, setClassLevel] = useState('Class 12');
  const [preparingFor, setPreparingFor] = useState<string[]>(['JEE Main']);
  const [examYear, setExamYear] = useState(2027);
  const [schoolName, setSchoolName] = useState('CompeteEdu');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const toggleExam = (exam: string) => {
    setPreparingFor((prev) =>
      prev.includes(exam) ? prev.filter((e) => e !== exam) : [...prev, exam]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/student/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          mobile,
          password,
          classLevel,
          preparingFor: preparingFor.length ? preparingFor : ['JEE Main'],
          examYear,
          schoolName
        })
      });
      loginUser(res.token, res.user);
      setStep(3);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Subtle Ambient Mesh Glows */}
      <div className="pointer-events-none absolute -top-40 -left-32 w-[480px] h-[480px] rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 w-[480px] h-[480px] rounded-full bg-violet-600/20 blur-[120px]" />

      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl shadow-black/40 border border-slate-200/80 relative z-10">
        <div className="flex items-center justify-between mb-5">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-slate-500 hover:text-slate-900 p-1 -ml-1 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <CompeteEduLogo size={32} className="rounded-xl" />
              <span className="font-display font-extrabold text-slate-900">CompeteEdu</span>
            </div>
          )}
          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
            Step {step} of 3
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full mb-6 overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Create your account</h1>
              <p className="text-sm text-slate-500 mt-1">Mock tests, PYQs, and analytics for JEE Main &amp; Advanced.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mobile number</label>
              <div className="flex gap-2">
                <span className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 font-medium">+91</span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="98765 43412"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Create password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                required
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!email || !password) {
                  setError('Please enter email and password');
                  return;
                }
                setError('');
                setStep(2);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-center text-xs text-slate-500 pt-2">
              Already have an account?{' '}
              <Link to="/login" className="text-blue-600 font-semibold hover:underline">Log in</Link>
            </p>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Personalize your track</h1>
              <p className="text-sm text-slate-500 mt-1">Tailor your JEE Main &amp; JEE Advanced workspace.</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Class</label>
              <div className="flex flex-wrap gap-2">
                {['Class 11', 'Class 12', '12th passed'].map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassLevel(cls)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      classLevel === cls
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Target Exam</label>
              <div className="flex flex-wrap gap-2">
                {['JEE Main', 'JEE Advanced'].map((ex) => {
                  const active = preparingFor.includes(ex);
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => toggleExam(ex)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ex}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Target Year</label>
              <div className="flex gap-2">
                {[2027, 2028, 2029].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setExamYear(yr)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      examYear === yr
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">School / Institute</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Finish sign-up'}
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="text-center space-y-5 py-2">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-600/25">
              <Check className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">You&apos;re all set!</h1>
              <p className="text-sm text-slate-500 mt-1">Your JEE Main &amp; JEE Advanced workspace is ready.</p>
            </div>
            <button
              onClick={() => navigate('/student')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              Enter Workspace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
