import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { KairoAppIcon } from './KairoBrand';
import { SITE_CONFIG } from '../config/site';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'form' | 'test_gateway'>('form');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/polar/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not start Polar checkout.');
      }

      setCheckoutId(data.checkoutId);
      sessionStorage.setItem('kairo_polar_checkout_id', data.checkoutId);

      if (data.mode === 'polar' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      setStep('test_gateway');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleSimulatePolarPayment = async () => {
    if (!checkoutId || inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/test/simulate-polar-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutId, eventType: 'order.paid' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Webhook verification failed.');
      }

      onClose();
      setStep('form');
      navigate(`/purchase-success?checkout_id=${encodeURIComponent(checkoutId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed.');
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  };

  const resetAndClose = () => {
    setError(null);
    setStep('form');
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

            {step === 'form' && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <KairoAppIcon withTile size={28} />
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0B1221]">
                      {SITE_CONFIG.productName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Guest checkout — no account registration required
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

                <form onSubmit={handleCheckoutSubmit} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Email address (for license key &amp; receipt)
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1221] focus:border-[#1E6BFF] focus:outline-none focus:ring-2 focus:ring-[#1E6BFF]/20"
                    />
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
              </div>
            )}

            {step === 'test_gateway' && (
              <div className="text-center">
                <div className="mx-auto flex justify-center mb-3">
                  <KairoAppIcon withTile size={34} />
                </div>
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 mb-2">
                  Polar.sh Local Sandbox Simulation
                </span>
                <h3 className="text-lg font-extrabold text-[#0B1221]">
                  Complete {SITE_CONFIG.productPrice} Checkout
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Customer email: <strong className="text-[#0B1221]">{email}</strong>
                </p>

                <div className="mt-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 p-4 text-left text-xs text-slate-600 space-y-1.5">
                  <div className="flex justify-between font-semibold text-[#0B1221]">
                    <span>{SITE_CONFIG.productName}</span>
                    <span>{SITE_CONFIG.productPrice}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Dispatches a signed Polar <code>order.paid</code> webhook to{' '}
                    <code>/api/webhooks/polar</code>, issues a license entitlement, sends
                    the confirmation email, and redirects to <code>/purchase-success</code>.
                  </p>
                </div>

                {error && (
                  <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleSimulatePolarPayment}
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 text-sm shadow-sm transition cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Complete Test Payment — {SITE_CONFIG.productPrice}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 py-1.5 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
