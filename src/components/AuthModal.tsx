import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  LogOut,
  Phone,
  Mail,
  Lock,
  MapPin,
  Check,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  sanitizeText,
  isValidEmail,
  isValidIndianPhone,
  sha256Hex,
} from '../utils/security';
import { apiFetch } from '../utils/api';

const EASE = [0.22, 1, 0.36, 1] as const;

const USERS_KEY = 'clothico_users_v1';
const LOCK_KEY = 'clothico_auth_lock_v1';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;
const ALLOW_LOCAL_FALLBACK = import.meta.env.DEV;

export interface ClothicoUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  address?: string;
  role: 'admin' | 'customer';
}

interface StoredUser extends ClothicoUser {
  passwordHash: string;
  salt: string;
}

interface LockState {
  attempts: number;
  lockedUntil: number;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: ClothicoUser | null;
  onAuthSuccess: (user: ClothicoUser) => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
}

const GoogleGlyph = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
    <path
      fill="currentColor"
      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
    />
  </svg>
);

const AppleGlyph = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onAuthSuccess,
  onLogout,
  onOpenAdmin,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [requires2fa, setRequires2fa] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSuccessMsg('');
    setRequires2fa(false);
    setTotpCode('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, mode, onClose]);

  const readUsers = (): StoredUser[] => {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const getLockState = (): LockState => {
    try {
      const raw = localStorage.getItem(LOCK_KEY);
      return raw ? JSON.parse(raw) : { attempts: 0, lockedUntil: 0 };
    } catch {
      return { attempts: 0, lockedUntil: 0 };
    }
  };

  const recordFailedAttempt = (): number => {
    const state = getLockState();
    const nextAttempts = state.attempts + 1;
    const lockedUntil = nextAttempts >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
    try {
      localStorage.setItem(
        LOCK_KEY,
        JSON.stringify({
          attempts: lockedUntil ? 0 : nextAttempts,
          lockedUntil,
        })
      );
    } catch {
      // ignore
    }
    return lockedUntil;
  };

  const resetLockState = () => {
    try {
      localStorage.removeItem(LOCK_KEY);
    } catch {
      // ignore
    }
  };

  const handleQuickOAuth = (provider: 'Google' | 'Apple') => {
    const quickUser: ClothicoUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: `${provider} Guest`,
      phone: '6005569744',
      email: `${provider.toLowerCase()}@clothico.in`,
      role: 'customer',
    };
    onAuthSuccess(quickUser);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const lock = getLockState();
    if (lock.lockedUntil > Date.now()) {
      const secs = Math.ceil((lock.lockedUntil - Date.now()) / 1000);
      setError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        if (!isValidEmail(email) || !isValidIndianPhone(phone)) {
          setError('Enter your registered email and 10-digit mobile number.');
          return;
        }
        if (password.length < 8) {
          setError('New password must be at least 8 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const res = await apiFetch('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            newPassword: password,
            ...(requires2fa ? { totpCode: totpCode.trim() } : {}),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          requires2fa?: boolean;
          message?: string;
          error?: string;
        };
        if (res.ok && data.requires2fa) {
          setRequires2fa(true);
          setError('');
          return;
        }
        if (!res.ok) {
          setError(data.error || 'Could not reset password.');
          return;
        }
        setPassword('');
        setConfirmPassword('');
        setRequires2fa(false);
        setTotpCode('');
        setMode('login');
        setSuccessMsg(data.message || 'Password updated! Please log in.');
        return;
      }

      if (mode === 'signup') {
        const cleanEmail = sanitizeText(email, 120).toLowerCase();
        const cleanPhone = sanitizeText(phone, 20);
        const fullName = `${sanitizeText(firstName, 40)} ${sanitizeText(lastName, 40)}`.trim();

        if (!fullName || !isValidEmail(cleanEmail) || !isValidIndianPhone(cleanPhone)) {
          setError('Enter a valid name, email, and 10-digit mobile number.');
          return;
        }
        if (password.length < 8) {
          setError('Password must be at least 8 characters.');
          return;
        }

        // Try backend API first
        try {
          const res = await apiFetch('/auth/signup', {
            method: 'POST',
            body: JSON.stringify({
              name: fullName,
              phone: cleanPhone,
              email: cleanEmail,
              password,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { user: ClothicoUser };
            resetLockState();
            onAuthSuccess(data.user);
            onClose();
            return;
          }
          if (res.status < 500) {
            const errData = (await res.json().catch(() => ({}))) as { error?: string };
            setError(errData.error || 'Could not create account.');
            return;
          }
        } catch {
          // Backend offline in Vite-only preview — continue to local customer signup
        }

        if (!ALLOW_LOCAL_FALLBACK) {
          setError('Service unavailable. Please try again shortly.');
          return;
        }

        const users = readUsers();
        if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
          setError('An account with this email already exists. Log in instead.');
          return;
        }

        const salt = crypto.randomUUID();
        const passwordHash = await sha256Hex(`${salt}:${password}`);
        const newUser: StoredUser = {
          id: `usr-${crypto.randomUUID().slice(0, 8)}`,
          name: fullName,
          phone: cleanPhone,
          email: cleanEmail,
          role: 'customer',
          salt,
          passwordHash,
        };
        localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
        const { passwordHash: _ph, salt: _s, ...publicUser } = newUser;
        resetLockState();
        onAuthSuccess(publicUser);
        onClose();
        return;
      }

      // LOGIN: Backend API first (HTTP-only cookie + CSRF token)
      const identifier = sanitizeText(email, 120).toLowerCase();
      try {
        const res = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: identifier,
            password,
            ...(requires2fa ? { totpCode: totpCode.trim() } : {}),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            requires2fa?: boolean;
            role: 'admin' | 'customer';
            user?: ClothicoUser;
          };
          if (data.requires2fa) {
            setRequires2fa(true);
            setError('');
            return;
          }
          const authedUser: ClothicoUser = data.user ?? {
            id: 'session-user',
            name: data.role === 'admin' ? 'CLOTHICO Admin' : 'CLOTHICO Customer',
            phone: '6005569744',
            email: identifier,
            role: data.role,
          };
          resetLockState();
          onAuthSuccess(authedUser);
          onClose();
          if (authedUser.role === 'admin') {
            onOpenAdmin?.();
          }
          return;
        }
        if (res.status === 401 || res.status === 429) {
          recordFailedAttempt();
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          setError(errData.error || 'Invalid credentials.');
          return;
        }
      } catch {
        // Backend API not running on port 4000 — check local customer accounts
      }

      if (!ALLOW_LOCAL_FALLBACK) {
        setError('Unable to reach authentication server.');
        return;
      }

      const users = readUsers();
      const matched = users.find(
        (u) => u.email.toLowerCase() === identifier || u.phone === identifier
      );
      if (!matched) {
        recordFailedAttempt();
        setError('Invalid credentials. (Admin login requires the API server running.)');
        return;
      }

      const candidateHash = await sha256Hex(`${matched.salt}:${password}`);
      if (candidateHash !== matched.passwordHash) {
        const lockedUntil = recordFailedAttempt();
        setError(
          lockedUntil
            ? 'Too many failed attempts. Locked for 60s.'
            : 'Invalid email/phone or password.'
        );
        return;
      }

      resetLockState();
      const { passwordHash: _ph, salt: _s, ...publicUser } = matched;
      onAuthSuccess({ ...publicUser, role: 'customer' });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={user ? 'Account profile' : mode === 'signup' ? 'Create account' : 'Log in'}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="pointer-events-auto w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#262421] rounded-[24px] p-2.5 border border-[#EFE9DE]/10"
            >
              <div className="bg-[#161513] rounded-[18px] p-5 sm:p-7 border border-[#EFE9DE]/8">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="space-y-1">
                    <h2 className="font-[family-name:var(--font-display)] text-2xl font-medium tracking-tight text-[#EFE9DE]">
                      {user
                        ? 'CLOTHICO Account'
                        : mode === 'signup'
                        ? 'Create your account'
                        : 'Log in'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#AAA398] leading-relaxed">
                      {user
                        ? user.role === 'admin'
                          ? 'Signed in as Store Admin.'
                          : 'Saved details auto-fill at checkout.'
                        : 'Order 450 GSM drops and save custom print details.'}
                    </p>
                  </div>
                  <button
                    onClick={onClose}
                    aria-label="Close account modal"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#1C1A18] hover:bg-[#262421] text-[#EFE9DE] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>

                {user ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-[12px] bg-[#1C1A18] border border-[#EFE9DE]/8 space-y-2.5 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#EFE9DE]">{user.name}</span>
                        <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-[11px] text-[#4CC38A]">
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {user.role === 'admin' ? 'Admin' : 'Active'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#AAA398]">
                        <Phone className="w-3.5 h-3.5 text-[#8A847A]" strokeWidth={1.5} />
                        <span className="font-[family-name:var(--font-mono)]">{user.phone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#AAA398]">
                        <Mail className="w-3.5 h-3.5 text-[#8A847A]" strokeWidth={1.5} />
                        <span>{user.email}</span>
                      </div>
                      {user.address && (
                        <div className="flex items-start gap-2 text-xs text-[#AAA398]">
                          <MapPin className="w-3.5 h-3.5 text-[#8A847A] shrink-0 mt-0.5" strokeWidth={1.5} />
                          <span>{user.address}</span>
                        </div>
                      )}
                    </div>

                    {user.role === 'admin' && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdmin();
                        }}
                        className="w-full h-11 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] text-[#12110F] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                        <span>Open Admin Panel</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        onClose();
                      }}
                      className="w-full h-10 rounded-lg border border-[#EFE9DE]/12 bg-[#1C1A18] hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-[#AAA398]" strokeWidth={1.5} />
                      <span>Sign out</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-[#1C1A18] rounded-xl p-1 border border-[#EFE9DE]/8">
                        <button
                          type="button"
                          onClick={() => handleQuickOAuth('Google')}
                          className="h-10 w-full rounded-lg hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                        >
                          <GoogleGlyph />
                          <span>Google</span>
                        </button>
                      </div>
                      <div className="bg-[#1C1A18] rounded-xl p-1 border border-[#EFE9DE]/8">
                        <button
                          type="button"
                          onClick={() => handleQuickOAuth('Apple')}
                          className="h-10 w-full rounded-lg hover:bg-[#262421] text-xs font-medium text-[#EFE9DE] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                        >
                          <AppleGlyph />
                          <span>Apple</span>
                        </button>
                      </div>
                    </div>

                    <div className="my-4 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#EFE9DE]/10" />
                      <span className="text-[#8A847A] shrink-0 text-xs">
                        {mode === 'signup' ? 'or sign up with email' : 'or log in with email'}
                      </span>
                      <div className="h-px flex-1 bg-[#EFE9DE]/10" />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                      {mode === 'signup' && (
                        <>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <label htmlFor="auth2-firstname" className="block text-xs font-medium text-[#AAA398]">
                                First name
                              </label>
                              <div className="relative">
                                <User className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                                <input
                                  id="auth2-firstname"
                                  type="text"
                                  placeholder="Aarav"
                                  autoComplete="given-name"
                                  value={firstName}
                                  onChange={(e) => setFirstName(e.target.value)}
                                  className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                                  required
                                />
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <label htmlFor="auth2-lastname" className="block text-xs font-medium text-[#AAA398]">
                                Last name
                              </label>
                              <div className="relative">
                                <User className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                                <input
                                  id="auth2-lastname"
                                  type="text"
                                  placeholder="Dogra"
                                  autoComplete="family-name"
                                  value={lastName}
                                  onChange={(e) => setLastName(e.target.value)}
                                  className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                                  required
                                />
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label htmlFor="auth2-phone" className="block text-xs font-medium text-[#AAA398]">
                              Phone / WhatsApp
                            </label>
                            <div className="relative">
                              <Phone className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                              <input
                                id="auth2-phone"
                                type="tel"
                                placeholder="10-digit mobile number"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                                required
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="space-y-1.5">
                        <label htmlFor="auth2-email" className="block text-xs font-medium text-[#AAA398]">
                          {mode === 'signup' ? 'Email' : 'Email or phone'}
                        </label>
                        <div className="relative">
                          <Mail className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                          <input
                            id="auth2-email"
                            type={mode === 'signup' ? 'email' : 'text'}
                            placeholder={mode === 'signup' ? 'you@email.com' : 'you@email.com or 6005569744'}
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="auth2-password" className="block text-xs font-medium text-[#AAA398]">
                            {mode === 'forgot' ? 'New Password' : 'Password'}
                          </label>
                          {mode === 'login' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMode('forgot');
                                setPassword('');
                                setConfirmPassword('');
                                setError('');
                                setSuccessMsg('');
                              }}
                              className="text-[11px] font-medium text-[#FF4D1C] hover:underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                          <input
                            id="auth2-password"
                            type="password"
                            placeholder={mode === 'login' ? 'Enter password' : 'Min. 8 characters'}
                            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                            required
                            minLength={mode === 'login' ? 6 : 8}
                          />
                        </div>
                      </div>

                      {mode === 'forgot' && (
                        <>
                          <div className="space-y-1.5">
                            <label htmlFor="auth2-forgot-phone" className="block text-xs font-medium text-[#AAA398]">
                              Registered Phone Number
                            </label>
                            <div className="relative">
                              <Phone className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                              <input
                                id="auth2-forgot-phone"
                                type="tel"
                                placeholder="10-digit mobile number"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                                required
                              />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label htmlFor="auth2-confirm-password" className="block text-xs font-medium text-[#AAA398]">
                              Confirm New Password
                            </label>
                            <div className="relative">
                              <Lock className="text-[#8A847A] absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" strokeWidth={1.5} />
                              <input
                                id="auth2-confirm-password"
                                type="password"
                                placeholder="Repeat new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full h-11 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 focus:border-[#FF4D1C] outline-none pl-10 pr-3 text-sm text-[#EFE9DE] placeholder:text-[#8A847A]"
                                required
                                minLength={8}
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {requires2fa && (mode === 'login' || mode === 'forgot') && (
                        <div className="space-y-1.5 rounded-xl border border-[#FF4D1C]/35 bg-[#FF4D1C]/10 p-3">
                          <label htmlFor="auth2-totp" className="block text-xs font-medium text-[#EFE9DE]">
                            2-Factor Authentication Code
                          </label>
                          <input
                            id="auth2-totp"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            placeholder="Enter 6-digit code"
                            value={totpCode}
                            onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            className="w-full h-10 rounded-lg bg-[#161513] border border-[#EFE9DE]/15 focus:border-[#FF4D1C] outline-none px-3 text-sm font-[family-name:var(--font-mono)] tracking-[0.25em] text-[#EFE9DE] placeholder:tracking-normal placeholder:text-[#8A847A]"
                            required
                            autoFocus
                          />
                          <p className="text-[11px] text-[#AAA398]">
                            Open Google Authenticator / Authy and enter the 6-digit code.
                          </p>
                        </div>
                      )}

                      {successMsg && (
                        <p className="text-xs text-[#4CC38A]">{successMsg}</p>
                      )}

                      {error && (
                        <p className="text-xs text-[#E5484D]">{error}</p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-11 rounded-lg bg-[#FF4D1C] hover:bg-[#e54317] disabled:opacity-60 text-[#12110F] font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                      >
                        <span>
                          {submitting
                            ? 'Please wait...'
                            : mode === 'signup'
                            ? 'Create account'
                            : mode === 'forgot'
                            ? 'Reset password'
                            : 'Log in'}
                        </span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </form>

                    <div className="mt-4 text-center text-xs text-[#8A847A]">
                      {mode === 'forgot' ? (
                        <>
                          Remembered your password?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError('');
                            }}
                            className="text-[#EFE9DE] hover:text-[#FF4D1C] font-medium cursor-pointer"
                          >
                            Back to Log in
                          </button>
                        </>
                      ) : mode === 'signup' ? (
                        <>
                          Already have an account?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError('');
                            }}
                            className="text-[#EFE9DE] hover:text-[#FF4D1C] font-medium cursor-pointer"
                          >
                            Log in
                          </button>
                        </>
                      ) : (
                        <>
                          New to CLOTHICO?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('signup');
                              setError('');
                            }}
                            className="text-[#EFE9DE] hover:text-[#FF4D1C] font-medium cursor-pointer"
                          >
                            Sign up
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
