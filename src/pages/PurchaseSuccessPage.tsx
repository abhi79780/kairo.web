import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Mail,
  AlertCircle,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { LegalLayout } from '../components/LegalLayout';
import { KairoAppIcon, KairoMascot, WindowsLogo } from '../components/KairoBrand';
import { SITE_CONFIG } from '../config/site';
import { useAuth } from '../context/AuthContext';

interface OrderStatusResponse {
  status: 'pending' | 'paid' | 'refunded';
  entitlement?: string;
  email?: string;
  orderId?: string;
  installerFilename?: string;
  downloadUrl?: string;
  message?: string;
}

export const PurchaseSuccessPage: React.FC = () => {
  const { user, loading: authLoading, getIdToken, refreshEntitlement } = useAuth();
  const [searchParams] = useSearchParams();
  const checkoutId =
    searchParams.get('checkout_id') ||
    sessionStorage.getItem('kairo_polar_checkout_id') ||
    '';

  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [polling, setPolling] = useState<boolean>(false);
  const [timedOut, setTimedOut] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadStarted, setDownloadStarted] = useState<boolean>(false);
  const hasTriggeredDownloadRef = useRef<boolean>(false);
  const pollRunRef = useRef<number>(0);

  const triggerDownload = useCallback((url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadStarted(true);
  }, []);

  const startPolling = useCallback(async () => {
    if (!user) return;
    const runId = ++pollRunRef.current;
    setPolling(true);
    setTimedOut(false);
    setError(null);

    const retryDelaysMs = [
      1500, 2000, 2500, 3000, 4000, 5000, 5000, 5000, 5000, 5000, 5000,
    ];

    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
      if (pollRunRef.current !== runId) return;
      try {
        const token = await getIdToken();
        if (!token) break;
        const res = await fetch(
          `/api/polar/order-status?checkout_id=${encodeURIComponent(checkoutId)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const rawText = await res.text();
        if (res.ok && rawText.trim().startsWith('{')) {
          const data: OrderStatusResponse = JSON.parse(rawText);
          if (pollRunRef.current !== runId) return;
          setOrder(data);
          setError(null);

          if (data.status === 'paid' && data.entitlement === 'active') {
            setPolling(false);
            void refreshEntitlement(true);
            if (data.downloadUrl && !hasTriggeredDownloadRef.current) {
              hasTriggeredDownloadRef.current = true;
              const fname =
                data.installerFilename || SITE_CONFIG.installerFilename;
              triggerDownload(data.downloadUrl, fname);
            }
            return;
          }

          if (data.status === 'refunded') {
            setPolling(false);
            void refreshEntitlement(true);
            return;
          }
        } else if (res.status >= 500) {
          setError(
            'Temporary server error while checking Polar payment status. Retrying...'
          );
        } else if (res.status === 404) {
          setError('Order not found yet. Please wait a moment and try again.');
        }
      } catch {
        setError('Network error while checking payment status. Retrying...');
      }

      if (attempt < retryDelaysMs.length) {
        await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
      }
    }

    if (pollRunRef.current === runId) {
      setPolling(false);
      setTimedOut(true);
    }
  }, [user, checkoutId, getIdToken, refreshEntitlement, triggerDownload]);

  useEffect(() => {
    if (authLoading || !user) return;
    startPolling();
    return () => {
      pollRunRef.current++;
    };
  }, [authLoading, user, startPolling]);

  const activeFilename =
    order?.installerFilename || SITE_CONFIG.installerFilename;

  return (
    <LegalLayout
      title="Purchase Confirmation"
      subtitle={`Thank you for choosing ${SITE_CONFIG.brandName} for Windows.`}
    >
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <KairoAppIcon withTile size={30} />
          <KairoMascot size={62} />
        </div>

        {!authLoading && !user ? (
          <div className="max-w-lg mx-auto">
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              Sign in to verify your purchase
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Sign in with your Kairo account to verify your payment entitlement and
              download {SITE_CONFIG.installerFilename}.
            </p>
            <div className="mt-5">
              <Link
                to={`/login?next=${encodeURIComponent(
                  `/purchase-success${checkoutId ? `?checkout_id=${checkoutId}` : ''}`
                )}`}
                className="inline-flex items-center justify-center rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 px-6 text-sm shadow-sm transition"
              >
                Sign In to Continue
              </Link>
            </div>
          </div>
        ) : order?.status === 'refunded' ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800 mb-3">
              <AlertCircle className="h-3.5 w-3.5" />
              Order Refunded
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              This order has been refunded
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              The lifetime entitlement associated with this order has been revoked.
              Contact{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-[#1E6BFF] font-semibold hover:underline"
              >
                {SITE_CONFIG.supportEmail}
              </a>{' '}
              for assistance.
            </p>
          </div>
        ) : order?.status === 'paid' && order.entitlement === 'active' ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 mb-3">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Payment Verified • Lifetime Access Active
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1221]">
              Your {SITE_CONFIG.brandName} purchase is confirmed. Your download is starting.
            </h2>
            <p className="mt-2.5 text-sm font-semibold text-[#1E6BFF]">
              {downloadStarted
                ? 'Your Kairo purchase is confirmed. Your download is starting.'
                : 'Preparing your Kairo installer download...'}
            </p>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Kairo Lifetime is linked to your account (
              <strong className="text-[#0B1221]">
                {order.email || user?.email}
              </strong>
              ). Installer file: <code className="font-mono text-xs">{activeFilename}</code>
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {order.downloadUrl && (
                <a
                  href={order.downloadUrl}
                  download={activeFilename}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3.5 px-6 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition"
                >
                  <WindowsLogo size={15} />
                  Download Kairo for Windows
                </a>
              )}
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0B1221] font-semibold py-3.5 px-5 text-sm transition"
              >
                Open Account Dashboard
              </Link>
            </div>
          </div>
        ) : timedOut ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 mb-3">
              <Clock className="h-3.5 w-3.5" />
              Verification Still Pending
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              Payment confirmation is taking longer than usual
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              We have not received final confirmation from Polar yet. Please refresh this
              page or click Check Again in a few seconds. If your payment completed,
              your download will also be available in your{' '}
              <Link to="/dashboard" className="text-[#1E6BFF] font-semibold hover:underline">
                Account Dashboard
              </Link>
              .
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={startPolling}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 px-5 text-sm shadow-sm transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Verification
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-bold text-[#1E6BFF] mb-3">
              <Clock className="h-3.5 w-3.5" />
              {polling ? 'Verifying Polar Payment...' : 'Order Processing'}
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              Your order is being processed
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              We are confirming your Polar payment and linking Kairo Lifetime to your
              account. Your download will start automatically once verified.
            </p>
            {error && (
              <p className="mt-3 text-xs text-rose-600 font-medium">{error}</p>
            )}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
          <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1221] mb-1.5">
              <UserCheck className="h-4 w-4 text-[#1E6BFF]" />
              Automatic Account Unlock
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Install {activeFilename} on Windows 10/11 and sign in with your Kairo
              account email and password.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1221] mb-1.5">
              <Mail className="h-4 w-4 text-[#1E6BFF]" />
              Receipt &amp; Confirmation
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              A purchase confirmation email with your Windows installer link is sent to
              your account email address.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <Link to="/dashboard" className="text-[#1E6BFF] font-semibold hover:underline">
            Account Dashboard
          </Link>
          <span>•</span>
          <Link to="/download" className="hover:text-[#0B1221]">
            Windows Download
          </Link>
          <span>•</span>
          <Link to="/refund-policy" className="hover:text-[#0B1221]">
            Refund Policy
          </Link>
          <span>•</span>
          <Link to="/contact" className="hover:text-[#0B1221]">
            Need Help?
          </Link>
        </div>
      </div>
    </LegalLayout>
  );
};
