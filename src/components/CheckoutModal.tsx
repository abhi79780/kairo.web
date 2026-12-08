import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, Loader2, ShieldCheck, Mail, CheckCircle2 } from 'lucide-react';
import { KairoAppIcon } from './KairoBrand';
import { SITE_CONFIG } from '../config/site';
import { useAuth } from '../context/AuthContext';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ open, onClose }) => {
  const { user, isConfigured, login, register, resetPassword, getIdToken } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    setError(null);
    setInfo(null);

    if (!isConfigured) {
      setError('Firebase Authentication is not configured.');
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      if (authMode === 'login') {
        await login(email, password);
      } else if (authMode === 'register') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await register(email, password);
      } else {
        await resetPassword(email);
        setInfo('Password reset email sent. Check your inbox.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setLoading(true);

    try {
      const idToken = await getIdToken(true);
      if (!idToken) {
        throw new Error('Please sign in to your Kairo account before purchasing.');
      }

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      const rawText = await res.text();
      const contentType = res.headers.get('content-type') || '';
      let data: { error?: string; checkoutId?: string; checkoutUrl?: string } = {};

      if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`Invalid JSON response from server (HTTP ${res.status}).`);
        }
      } else if (!res.ok) {
        throw new Error(
          `Server error (HTTP ${res.status}): ${rawText.slice(0, 140) || 'Unable to reach checkout API.'}`
        );
      }

      if (!res.ok) {
        throw new Error(data.error || `Could not start Polar checkout (HTTP ${res.status}).`);
      }

      if (data.checkoutId) {
        sessionStorage.setItem('kairo_polar_checkout_id', data.checkoutId);
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      throw new Error('Polar checkout URL was not returned.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  };

  const resetAndClose = () => {
    setError(null);
    setInfo(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={resetAndClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl border border-slate-200 text-left max-h-[92vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close checkout dialog"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <KairoAppIcon withTile size={28} />
              <div>
                <h3 className="text-lg font-extrabold text-[#0B1221]">
                  {SITE_CONFIG.productName}
                </h3>
                <p className="text-xs text-slate-500">
                  {user
                    ? `Signed in as ${user.email}`
                    : 'Sign in or create an account to link your lifetime access'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/90 p-4 mb-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#0B1221]">
                  Kairo Desktop (Windows 10/11)
                </div>
                <div className="text-xs font-semibold text-[#1E6BFF] mt-0.5">
                  Lifetime access • One-time payment
                </div>
              </div>
              <div className="text-2xl font-extrabold text-[#0B1221]">
                {SITE_CONFIG.productPrice}
              </div>
            </div>

            {!user ? (
              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError(null);
                    }}
                    className={`flex-1 rounded-lg py-1.5 transition cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-white text-[#0B1221] shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError(null);
                    }}
                    className={`flex-1 rounded-lg py-1.5 transition cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-white text-[#0B1221] shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Sign In
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="modal-auth-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="modal-auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm text-[#0B1221] focus:border-[#1E6BFF] focus:outline-none focus:ring-2 focus:ring-[#1E6BFF]/20"
                    />
                  </div>
                </div>

                {authMode !== 'forgot' && (
                  <div>
                    <label
                      htmlFor="modal-auth-password"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Password
                    </label>
                    <input
                      id="modal-auth-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0B1221] focus:border-[#1E6BFF] focus:outline-none focus:ring-2 focus:ring-[#1E6BFF]/20"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                {info && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{info}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] disabled:opacity-60 text-white font-semibold py-3 text-sm shadow-sm transition cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {authMode === 'register'
                    ? 'Create Account & Continue'
                    : authMode === 'forgot'
                      ? 'Send Reset Email'
                      : 'Sign In & Continue'}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setAuthMode(authMode === 'forgot' ? 'login' : 'forgot')
                    }
                    className="text-[11px] font-medium text-slate-500 hover:text-[#1E6BFF] cursor-pointer"
                  >
                    {authMode === 'forgot' ? 'Back to Sign In' : 'Forgot password?'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCheckoutSubmit} className="space-y-3.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
                  Purchasing for account:{' '}
                  <strong className="text-[#0B1221]">{user.email}</strong>
                </div>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Full name <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1221] focus:border-[#1E6BFF] focus:outline-none focus:ring-2 focus:ring-[#1E6BFF]/20"
                  />
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <div className="rounded-xl bg-[#F8FAFF] border border-slate-200/80 px-3 py-2.5 text-xs text-slate-700 leading-relaxed">
                  I understand that this is a one-time digital software purchase
                  and that all sales are final, subject to applicable consumer
                  protection laws.
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] disabled:opacity-60 text-white font-semibold py-3 text-sm shadow-sm transition cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  Buy Kairo — {SITE_CONFIG.productPrice}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1E6BFF]" />
                  <span>Processed securely by Polar.sh</span>
                </div>

                <p className="text-[11px] text-center text-slate-500 leading-relaxed pt-1">
                  By continuing, you agree to our{' '}
                  <Link
                    to="/terms"
                    onClick={resetAndClose}
                    className="text-[#1E6BFF] hover:underline"
                  >
                    Terms of Service
                  </Link>
                  ,{' '}
                  <Link
                    to="/privacy-policy"
                    onClick={resetAndClose}
                    className="text-[#1E6BFF] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  ,{' '}
                  <Link
                    to="/refund-policy"
                    onClick={resetAndClose}
                    className="text-[#1E6BFF] hover:underline"
                  >
                    Refund Policy
                  </Link>
                  , and{' '}
                  <Link
                    to="/license-agreement"
                    onClick={resetAndClose}
                    className="text-[#1E6BFF] hover:underline"
                  >
                    Software License Agreement
                  </Link>
                  .
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
