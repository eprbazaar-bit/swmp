import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  UserProfileRecord,
  UserRole,
  isStaffRole,
} from '../types/phase3';
import { verifyTotpCode } from '../utils/totp';

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes inactivity auto-logout
const IDLE_WARNING_MS = 60 * 1000; // 60-second warning countdown

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfileRecord | null;
  loading: boolean;
  isAuthenticated: boolean;
  isStaff: boolean;
  role: UserRole | null;
  requiresTwoFactor: boolean;
  twoFactorVerified: boolean;
  idleWarningSeconds: number | null;
  inactivityLoggedOut: boolean;
  clearInactivityFlag: () => void;
  extendSession: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerCustomerAccount: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<{ verificationSent: boolean }>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  verifySessionTwoFactor: (code: string) => Promise<boolean>;
  enableTwoFactor: (secret: string, verificationCode: string) => Promise<boolean>;
  disableTwoFactor: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function get2faSessionKey(uid: string): string {
  return `swm_epr_2fa_ok_${uid}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);
  const [inactivityLoggedOut, setInactivityLoggedOut] = useState(false);

  const lastActivityRef = useRef<number>(Date.now());

  const loadOrBootstrapProfile = useCallback(async (user: User): Promise<UserProfileRecord | null> => {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const emailLower = (user.email || '').toLowerCase();
    const isBootstrap = emailLower === BOOTSTRAP_SUPER_ADMIN_EMAIL && user.emailVerified;

    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfileRecord, 'id'>;
      // If bootstrapped Super Admin signed in and profile isn't SUPER_ADMIN yet, elevate cleanly
      if (isBootstrap && data.role !== 'SUPER_ADMIN') {
        await updateDoc(userRef, {
          role: 'SUPER_ADMIN',
          active: true,
          updatedAt: serverTimestamp(),
        });
        return { id: snap.id, ...data, role: 'SUPER_ADMIN', active: true };
      }
      return { id: snap.id, ...data };
    }

    // Create initial profile document if email is verified (rules require email_verified)
    const initialRole: UserRole = isBootstrap ? 'SUPER_ADMIN' : 'CUSTOMER';
    const displayName = user.displayName || emailLower.split('@')[0] || 'SWM User';

    if (user.emailVerified) {
      await setDoc(userRef, {
        uid: user.uid,
        email: emailLower,
        displayName,
        role: initialRole,
        active: true,
        twoFactorEnabled: false,
        twoFactorSecret: '',
        customerId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: user.uid,
      uid: user.uid,
      email: emailLower,
      displayName,
      role: initialRole,
      active: true,
      twoFactorEnabled: false,
      twoFactorSecret: '',
      customerId: '',
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setTwoFactorVerified(false);
        setIdleWarningSeconds(null);
        setLoading(false);
        return;
      }

      try {
        const loaded = await loadOrBootstrapProfile(user);
        setProfile(loaded);
        const alreadyVerified = sessionStorage.getItem(get2faSessionKey(user.uid)) === 'true';
        setTwoFactorVerified(alreadyVerified || !loaded?.twoFactorEnabled);
      } catch (err) {
        console.error('Failed to load user profile:', err);
        setProfile(null);
      } finally {
        lastActivityRef.current = Date.now();
        setLoading(false);
      }
    });

    return () => unsub();
  }, [loadOrBootstrapProfile]);

  const signOutUser = useCallback(async () => {
    if (firebaseUser) {
      sessionStorage.removeItem(get2faSessionKey(firebaseUser.uid));
    }
    await signOut(auth);
    setProfile(null);
    setTwoFactorVerified(false);
    setIdleWarningSeconds(null);
  }, [firebaseUser]);

  // Automatic logout after inactivity
  useEffect(() => {
    if (!firebaseUser) {
      setIdleWarningSeconds(null);
      return;
    }

    const markActivity = () => {
      lastActivityRef.current = Date.now();
      setIdleWarningSeconds((prev) => (prev !== null ? null : prev));
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'keydown',
      'click',
      'scroll',
      'touchstart',
    ];
    events.forEach((evt) => window.addEventListener(evt, markActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = IDLE_TIMEOUT_MS - elapsed;
      if (remaining <= 0) {
        setInactivityLoggedOut(true);
        void signOutUser();
      } else if (remaining <= IDLE_WARNING_MS) {
        setIdleWarningSeconds(Math.ceil(remaining / 1000));
      } else {
        setIdleWarningSeconds(null);
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, markActivity));
      window.clearInterval(interval);
    };
  }, [firebaseUser, signOutUser]);

  const extendSession = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIdleWarningSeconds(null);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setInactivityLoggedOut(false);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerCustomerAccount = useCallback(
    async (displayName: string, email: string, password: string) => {
      setInactivityLoggedOut(false);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: displayName.trim() });
      await sendEmailVerification(cred.user);
      return { verificationSent: true };
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    setInactivityLoggedOut(false);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const verifySessionTwoFactor = useCallback(
    async (code: string) => {
      if (!firebaseUser || !profile?.twoFactorSecret) return false;
      const ok = await verifyTotpCode(profile.twoFactorSecret, code);
      if (ok) {
        sessionStorage.setItem(get2faSessionKey(firebaseUser.uid), 'true');
        setTwoFactorVerified(true);
      }
      return ok;
    },
    [firebaseUser, profile]
  );

  const enableTwoFactor = useCallback(
    async (secret: string, verificationCode: string) => {
      if (!firebaseUser) return false;
      const ok = await verifyTotpCode(secret, verificationCode);
      if (!ok) return false;
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
        updatedAt: serverTimestamp(),
      });
      sessionStorage.setItem(get2faSessionKey(firebaseUser.uid), 'true');
      setTwoFactorVerified(true);
      setProfile((prev) =>
        prev ? { ...prev, twoFactorEnabled: true, twoFactorSecret: secret } : prev
      );
      return true;
    },
    [firebaseUser]
  );

  const disableTwoFactor = useCallback(async () => {
    if (!firebaseUser) return;
    await updateDoc(doc(db, 'users', firebaseUser.uid), {
      twoFactorEnabled: false,
      twoFactorSecret: '',
      updatedAt: serverTimestamp(),
    });
    sessionStorage.removeItem(get2faSessionKey(firebaseUser.uid));
    setTwoFactorVerified(true);
    setProfile((prev) =>
      prev ? { ...prev, twoFactorEnabled: false, twoFactorSecret: '' } : prev
    );
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const loaded = await loadOrBootstrapProfile(firebaseUser);
    setProfile(loaded);
  }, [firebaseUser, loadOrBootstrapProfile]);

  const requiresTwoFactor = Boolean(
    firebaseUser && profile?.twoFactorEnabled && profile?.twoFactorSecret && !twoFactorVerified
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      loading,
      isAuthenticated: Boolean(firebaseUser && profile?.active),
      isStaff: Boolean(firebaseUser && profile?.active && isStaffRole(profile.role)),
      role: profile?.role ?? null,
      requiresTwoFactor,
      twoFactorVerified,
      idleWarningSeconds,
      inactivityLoggedOut,
      clearInactivityFlag: () => setInactivityLoggedOut(false),
      extendSession,
      signInWithEmail,
      registerCustomerAccount,
      signInWithGoogle,
      sendPasswordReset,
      verifySessionTwoFactor,
      enableTwoFactor,
      disableTwoFactor,
      refreshProfile,
      signOutUser,
    }),
    [
      firebaseUser,
      profile,
      loading,
      requiresTwoFactor,
      twoFactorVerified,
      idleWarningSeconds,
      inactivityLoggedOut,
      extendSession,
      signInWithEmail,
      registerCustomerAccount,
      signInWithGoogle,
      sendPasswordReset,
      verifySessionTwoFactor,
      enableTwoFactor,
      disableTwoFactor,
      refreshProfile,
      signOutUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
