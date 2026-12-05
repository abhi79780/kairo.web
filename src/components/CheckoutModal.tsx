import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  CheckCircle2,
  Lock,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import { KairoAppIcon, KairoMascot, WindowsLogo } from './KairoBrand';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

interface VerifiedPurchase {
  status: 'paid' | 'pending';
  email: string;
  paymentId?: string;
  licenseKey?: string;
  licenseType?: string;
  amountFormatted?: string;
  installerFilename?: string;
  downloadUrl?: string;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ open, onClose }) => {
  const [step, setStep] = useState<'form' | 'test_gateway' | 'verifying' | 'confirmed'>('form');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [purchase, setPurchase] = useState<VerifiedPurchase | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Handle return redirect from Dodo Payments (?checkout=return or ?payment_id=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get('payment_id');
    const isReturn = params.get('checkout') === 'return';
    const storedSession = sessionStorage.getItem('kairo_checkout_session');

    if (paymentId || (isReturn && storedSession)) {
      setStep('verifying');
      pollVerifiedPurchase({
        sessionId: storedSession || undefined,
        paymentId: paymentId || undefined,
      });
    }
  }, []);

  const pollVerifiedPurchase = async ({
    sessionId: sid,
    paymentId: pid,
  }: {
    sessionId?: string;
    paymentId?: string;
  }) => {
    setError(null);
    const query = sid
      ? `session_id=${encodeURIComponent(sid)}`
      : `payment_id=${encodeURIComponent(pid || '')}`;

    for (let attempt = 0; attempt < 15; attempt++) {
      try {
        const res = await fetch(`/api/purchase?${query}`);
        if (res.ok) {
          const data: VerifiedPurchase = await res.json();
          if (data.status === 'paid' && data.licenseKey && data.downloadUrl) {
            setPurchase(data);
            setStep('confirmed');
            sessionStorage.removeItem('kairo_checkout_session');
            // Clean URL query params
            if (window.location.search) {
              window.history.replaceState({}, '', window.location.pathname);
            }
            return;
          }
        }
      } catch {
        // retry briefly
      }
      await new Promise((r) => setTimeout(r, 800));
    }
    setError('Payment verification is still pending. Please check your email or try again.');
    setStep('form');
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not start checkout.');
      }

      setSessionId(data.sessionId);
      sessionStorage.setItem('kairo_checkout_session', data.sessionId);

      if (data.mode === 'dodo' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      // Local test mode: proceed to Dodo test payment step
      setStep('test_gateway');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateDodoPayment = async () => {
    if (!sessionId) return;
    setError(null);
    setLoading(true);
    setStep('verifying');

    try {
      const res = await fetch('/api/test/simulate-dodo-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Webhook verification failed.');
      }

      await pollVerifiedPurchase({ sessionId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed.');
      setStep('test_gateway');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLicense = async () => {
    if (!purchase?.licenseKey) return;
    try {
      await navigator.clipboard.writeText(purchase.licenseKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const resetAndClose = () => {
    if (step === 'confirmed') {
      setStep('form');
      setPurchase(null);
      setSessionId(null);
      setEmail('');
      setName('');
    }
    setError(null);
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

            {/* STEP 1: GUEST CHECKOUT FORM */}
            {step === 'form' && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <KairoAppIcon withTile size={28} />
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0B1221]">
                      Get Kairo for Windows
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
                  <div className="text-2xl font-extrabold text-[#0B1221]">$9.99</div>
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
                    Continue to Payment — $9.99
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1E6BFF]" />
                    <span>Secured by Dodo Payments • Instant Windows download</span>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 2: LOCAL TEST GATEWAY (when live Dodo keys are not configured) */}
            {step === 'test_gateway' && (
              <div className="text-center">
                <div className="mx-auto flex justify-center mb-3">
                  <KairoAppIcon withTile size={34} />
                </div>
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 mb-2">
                  Dodo Payments Test Mode
                </span>
                <h3 className="text-lg font-extrabold text-[#0B1221]">
                  Complete $9.99 Checkout
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Customer email: <strong className="text-[#0B1221]">{email}</strong>
                </p>

                <div className="mt-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 p-4 text-left text-xs text-slate-600 space-y-1.5">
                  <div className="flex justify-between font-semibold text-[#0B1221]">
                    <span>Kairo for Windows (Lifetime access)</span>
                    <span>$9.99</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Clicking below dispatches a signed Standard Webhooks{' '}
                    <code>payment.succeeded</code> event to the server to verify payment, generate your license key, send the confirmation email, and unlock the Windows installer.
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
                    onClick={handleSimulateDodoPayment}
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 text-sm shadow-sm transition cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Pay $9.99 &amp; Verify via Webhook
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

            {/* STEP 3: VERIFYING WEBHOOK */}
            {step === 'verifying' && (
              <div className="py-8 text-center">
                <Loader2 className="h-10 w-10 text-[#1E6BFF] animate-spin mx-auto mb-4" />
                <h3 className="text-lg font-extrabold text-[#0B1221]">
                  Verifying your payment...
                </h3>
                <p className="mt-1.5 text-xs text-slate-600">
                  Confirming server-side webhook and generating your Kairo license key.
                </p>
              </div>
            )}

            {/* STEP 4: PURCHASE CONFIRMATION PAGE */}
            {step === 'confirmed' && purchase && (
              <div className="text-center">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <KairoAppIcon withTile size={28} />
                  <KairoMascot size={56} />
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 mb-2">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Lifetime Access Confirmed
                </div>

                <h3 className="text-xl font-extrabold text-[#0B1221]">
                  Your Kairo purchase was successful!
                </h3>

                <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-[#1E6BFF]" />
                  <span>Confirmation sent to <strong className="text-[#0B1221]">{purchase.email}</strong></span>
                </div>

                {/* License Key Box */}
                <div className="mt-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 p-4 text-left">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Your License Key
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyLicense}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6BFF] hover:underline cursor-pointer"
                    >
                      {copiedKey ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-sm sm:text-base font-bold text-[#0B1221] select-all break-all">
                    {purchase.licenseKey}
                  </div>
                </div>

                {/* Protected Download Button */}
                <a
                  href={purchase.downloadUrl}
                  download={purchase.installerFilename || 'KairoSetup-1.00.exe'}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3.5 px-5 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition"
                >
                  <WindowsLogo size={15} />
                  Download for Windows ({purchase.installerFilename || 'KairoSetup-1.00.exe'})
                </a>

                {/* Activation Instructions */}
                <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-left text-xs text-slate-600 space-y-1">
                  <div className="font-bold text-[#0B1221]">Activation instructions</div>
                  <ol className="list-decimal list-inside space-y-0.5">
                    <li>Run <strong>KairoSetup-1.00.exe</strong> on Windows 10 or 11 (64-bit).</li>
                    <li>Launch Kairo from your Desktop or Start Menu.</li>
                    <li>Enter your license key above to unlock Lifetime Access.</li>
                  </ol>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
