import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';

interface AdminLoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid staff email or password. Please check your credentials and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in your Firebase Console. Use Google Sign-In below or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes or use Forgot Password.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completion.';
    case 'auth/invalid-email':
      return 'Enter a valid corporate email address.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in right now.';
  }
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onNavigate }) => {
  const {
    firebaseUser,
    profile,
    isStaff,
    requiresTwoFactor,
    inactivityLoggedOut,
    clearInactivityFlag,
    signInWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    verifySessionTwoFactor,
    signOutUser,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (firebaseUser && isStaff && !requiresTwoFactor) {
      onNavigate('/admin/dashboard');
    }
  }, [firebaseUser, isStaff, requiresTwoFactor, onNavigate]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    clearInactivityFlag();
    if (!email.trim() || !password) {
      setError('Enter both your authorized staff email and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfo('');
    clearInactivityFlag();
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter your registered staff email to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfo(
        'If this staff email is registered in Firebase Authentication, a password reset link has been sent.'
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const ok = await verifySessionTwoFactor(totpCode);
      if (!ok) {
        setError('Invalid 6-digit authenticator code. Please enter the current code.');
      } else {
        onNavigate('/admin/dashboard');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#061326] flex flex-col justify-between px-4 py-10">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-emerald-400 transition-colors mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to SWM EPR BAZAAR</span>
        </button>

        <div className="bg-white rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
          <div className="bg-[#0B1F3A] px-7 py-6 border-b border-white/10 space-y-3">
            <BrandLogo variant="light" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Authorized Staff Administration
              </p>
              <h1 className="font-display text-xl font-bold text-white mt-0.5">
                Admin Control Panel Sign In
              </h1>
            </div>
          </div>

          <div className="p-7 space-y-5">
            {inactivityLoggedOut && (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  You were automatically signed out after 15 minutes of inactivity for session
                  security. Sign in again to resume.
                </p>
              </div>
            )}

            {/* Signed in as non-staff warning */}
            {firebaseUser && profile && !isStaff && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-red-900">
                      Staff Authorization Required
                    </p>
                    <p className="text-xs text-red-800 leading-relaxed">
                      Signed in as <strong>{firebaseUser.email}</strong> (Role:{' '}
                      <span className="font-mono-tabular">{profile.role}</span>). Only authorized
                      Nyanvi EcoClean staff accounts can access the Admin Dashboard.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('/customer/dashboard')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                  >
                    Open Customer Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {/* Two-Factor Authentication Gate */}
            {firebaseUser && isStaff && requiresTwoFactor ? (
              <form onSubmit={handleVerify2FA} className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-[#0B1F3A]">
                      Two-Factor Authentication Required
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Enter the 6-digit verification code from your authenticator app for{' '}
                      <strong>{firebaseUser.email}</strong>.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-2fa-code"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    6-Digit Authenticator Code
                  </label>
                  <input
                    id="admin-2fa-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full px-4 py-3 text-center text-lg tracking-[0.4em] font-mono-tabular rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    autoFocus
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={busy || totpCode.length !== 6}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    {busy ? 'Verifying...' : 'Verify & Enter Dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="px-3.5 py-2.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Sign Out
                  </button>
                </div>
              </form>
            ) : mode === 'forgot' ? (
              <form onSubmit={handleForgotPassword} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    Authorized Staff Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@eprbazaar.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-red-600">
                    {error}
                  </p>
                )}
                {info && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-emerald-900">{info}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-50 rounded-lg transition-colors"
                >
                  {busy ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                  className="w-full text-center text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Back to Staff Sign In
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <form onSubmit={handleEmailLogin} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="admin-email"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Staff Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="admin-email"
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="staff@eprbazaar.com"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="admin-password"
                        className="block text-xs font-semibold text-[#0B1F3A]"
                      >
                        Password
                      </label>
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
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="admin-password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-semibold text-red-600 leading-relaxed">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-50 rounded-lg transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{busy ? 'Signing In...' : 'Sign In to Admin Panel'}</span>
                  </button>
                </form>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-500">or verify with workspace SSO</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-semibold text-[#0B1F3A] bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Continue with Google Workspace</span>
                </button>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
              <p className="font-semibold text-[#0B1F3A]">Restricted Internal Access</p>
              <p className="leading-relaxed">
                Public administrator registration is disabled. New staff credentials and role
                permissions are provisioned exclusively by a Super Admin of{' '}
                {SITE_CONFIG.companyName}.
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 mt-8 max-w-xl mx-auto leading-relaxed">
        {SITE_CONFIG.footerDisclaimer}
      </p>
    </div>
  );
};
