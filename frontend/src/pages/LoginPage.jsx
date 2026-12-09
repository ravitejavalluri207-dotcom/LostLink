import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_PERSONAS = [
  {
    label: 'Campus Student (User)',
    email: 'aarav@northgate.edu',
    displayName: 'Aarav Sharma',
    role: 'user',
    organisationId: 'campus-main',
    desc: 'Create lost/found reports, browse listings, track own cases.',
  },
  {
    label: 'Campus Finder',
    email: 'meera@northgate.edu',
    displayName: 'Meera Nair',
    role: 'finder',
    organisationId: 'campus-main',
    desc: 'Submit found reports with private verification details.',
  },
  {
    label: 'Campus Security (Org Admin)',
    email: 'security@northgate.edu',
    displayName: 'Campus Security Desk',
    role: 'org_admin',
    organisationId: 'campus-main',
    desc: 'Review & moderate reports within Northgate University Campus.',
  },
  {
    label: 'Platform Admin',
    email: 'ops@lostlink.local',
    displayName: 'LostLink Operations',
    role: 'platform_admin',
    organisationId: 'campus-main',
    desc: 'Full moderation across campus and public venues.',
  },
];

export default function LoginPage() {
  const { isFirebaseAuth, demoLogin, login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login({ email, password });
      } else {
        await register({ email, password, displayName, role, organisationId: 'campus-main' });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoPersona = async (persona) => {
    setError(null);
    setSubmitting(true);
    try {
      await demoLogin({
        email: persona.email,
        displayName: persona.displayName,
        role: persona.role,
        organisationId: persona.organisationId,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`mx-auto px-4 py-10 sm:px-6 lg:px-8 ${isFirebaseAuth ? 'max-w-md' : 'max-w-5xl'}`}>
      <div className={`grid gap-8 ${isFirebaseAuth ? '' : 'lg:grid-cols-12'}`}>
        <div
          className={`rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-6 shadow-xl sm:p-8 ${
            isFirebaseAuth ? '' : 'lg:col-span-6'
          }`}
        >
          <div className="flex gap-2 rounded-xl bg-[#111827] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                tab === 'login' ? 'bg-[#7557F6] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                tab === 'register' ? 'bg-[#7557F6] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 text-2xl font-bold text-[#F8FAFC]">
            {tab === 'login' ? 'Welcome back to LostLink' : 'Join LostLink'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to report items, view matches, and verify ownership safely.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="mt-6 space-y-4">
            {tab === 'register' && (
              <div>
                <label className="block text-sm font-medium text-slate-200">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Priya Patel"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-200">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@northgate.edu"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200">Password</label>
              <input
                type="password"
                required
                minLength={tab === 'register' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            {tab === 'register' && (
              <div>
                <label className="block text-sm font-medium text-slate-200">Account Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
                >
                  <option value="user">Reporter / Claimant (User)</option>
                  <option value="finder">Finder</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#7557F6] py-3 text-sm font-semibold text-white shadow-lg shadow-[#7557F6]/25 transition hover:bg-[#6446e5] disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : tab === 'login' ? 'Sign In' : 'Register Account'}
            </button>
          </form>

          {isFirebaseAuth && (
            <div className="mt-5 border-t border-slate-800 pt-5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full rounded-xl border border-slate-700 bg-[#111827] py-2.5 text-sm font-semibold text-slate-200 transition hover:border-[#22D3EE] hover:text-white disabled:opacity-60"
              >
                Continue with Google
              </button>
            </div>
          )}
        </div>

        {!isFirebaseAuth && (
          <div className="rounded-2xl border border-[#22D3EE]/30 bg-[#1F2937]/70 p-6 sm:p-8 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-medium text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Quick Role Access</span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-[#F8FAFC]">Try a Sample Account</h2>
            <p className="mt-1 text-sm text-slate-400">
              Switch between student, finder, and campus security roles in one tap.
            </p>

            <div className="mt-5 space-y-3">
              {DEMO_PERSONAS.map((persona) => (
                <button
                  key={persona.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoPersona(persona)}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827]/80 p-4 text-left transition hover:border-[#7557F6] hover:bg-[#111827] disabled:opacity-60"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {persona.role.includes('admin') ? (
                        <ShieldCheck className="h-4 w-4 text-[#22D3EE]" />
                      ) : (
                        <UserCheck className="h-4 w-4 text-[#7557F6]" />
                      )}
                      <span className="text-sm font-semibold text-[#F8FAFC]">{persona.label}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{persona.desc}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#1F2937] px-2.5 py-1 text-[11px] font-medium text-[#22D3EE]">
                    Sign in
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
