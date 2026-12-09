import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Headphones,
  Lock,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAssistModal: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, onOpenAssistModal }) => {
  const { settings } = useSiteSettings();
  const {
    firebaseUser,
    isStaff,
    signInWithEmail,
    registerCustomerAccount,
    signInWithGoogle,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (firebaseUser) {
      onNavigate(isStaff ? '/admin/dashboard' : '/customer/dashboard');
    }
  }, [firebaseUser, isStaff, onNavigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid work email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'forgot') {
        await sendPasswordReset(email);
        setInfo('Password reset email sent if an account exists for this address.');
      } else if (mode === 'signup') {
        if (!displayName.trim() || password.length < 6) {
          setError('Enter your name and a password of at least 6 characters.');
          setBusy(false);
          return;
        }
        await registerCustomerAccount(displayName, email, password);
        setInfo(
          'Customer account created! Please verify your email from your inbox, then sign in to access your Customer Dashboard.'
        );
      } else {
        if (password.length < 6) {
          setError('Enter your password (6+ characters).');
          setBusy(false);
          return;
        }
        await signInWithEmail(email, password);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password sign-in is not yet enabled on the Firebase project. Please use Google Sign-In below.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Try again or use Forgot Password.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to authenticate right now.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#F7FAF9] py-16 lg:py-20">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <p className="text-xs font-semibold text-emerald-700">
            SWM EPR BAZAAR · Customer &amp; Official Portal Access
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
            Customer Compliance Portal &amp; Official Portal Access
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to your private {settings.companyName} Customer Dashboard to track SWM
            applications and upload documents, or proceed directly to the external official portal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Private Customer Portal */}
          <div className="bg-white rounded-2xl p-7 border border-[#0B1F3A]/10 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                  {mode === 'signup'
                    ? 'Create Customer Portal Login'
                    : mode === 'forgot'
                      ? 'Reset Customer Password'
                      : 'Customer Portal Sign In'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/admin/login')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:text-emerald-700"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Staff Admin</span>
              </button>
            </div>

            {info && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-900 leading-relaxed">{info}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="cust-name"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    Full Name / Company Representative
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Rajesh Sharma"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Registered Work Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="compliance@company.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#0B1F3A]"
                    >
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                          setInfo('');
                        }}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs font-semibold text-red-600 leading-relaxed">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-50 rounded-lg transition-colors"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signup'
                    ? 'Create Customer Account'
                    : mode === 'forgot'
                      ? 'Send Password Reset Link'
                      : 'Sign In to Customer Dashboard'}
              </button>
            </form>

            {mode !== 'forgot' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-[#0B1F3A] bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Continue with Google</span>
              </button>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-[#0B1F3A]/8">
              {mode === 'signin' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    setInfo('');
                  }}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
                >
                  New customer? Create portal login
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                    setInfo('');
                  }}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
                >
                  Already have a login? Sign in
                </button>
              )}

              <button
                type="button"
                onClick={onOpenAssistModal}
                className="font-semibold text-[#0B1F3A] hover:text-emerald-700 underline underline-offset-4"
              >
                WhatsApp Assistance
              </button>
            </div>
          </div>

          {/* Card 2: External Official Portal Redirect */}
          <div className="bg-[#0B1F3A] text-white rounded-2xl p-7 border border-white/10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-emerald-300">External Government Portal</p>
              <h2 className="font-display text-xl font-bold text-white">
                Direct Official Portal Registration / Login
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                SWM EPR BAZAAR is an independent private platform by {settings.companyName} and does
                not collect or store government portal passwords. To sign in or register directly on
                the official portal, use the external link below.
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={SITE_CONFIG.officialRegistrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
              >
                <span>Open Official Portal in New Tab</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenAssistModal}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-white/10 hover:bg-white/18 rounded-lg transition-colors"
              >
                <Headphones className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                <span>Want Us to Complete Your Registration?</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
