import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Mail, AlertCircle, UserCheck } from 'lucide-react';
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
  const { user, loading: authLoading, getIdToken } = useAuth();
  const [searchParams] = useSearchParams();
  const checkoutId =
    searchParams.get('checkout_id') ||
    sessionStorage.getItem('kairo_polar_checkout_id') ||
    '';

  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [polling, setPolling] = useState<boolean>(Boolean(checkoutId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setPolling(false);
      return;
    }

    let cancelled = false;

    const poll = async () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        if (cancelled) return;
        try {
          const token = await getIdToken();
          if (!token) break;
          const res = await fetch(
            `/api/polar/order-status?checkout_id=${encodeURIComponent(checkoutId)}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          if (res.ok) {
            const data: OrderStatusResponse = await res.json();
            if (cancelled) return;
            setOrder(data);
            if (data.status === 'paid' || data.status === 'refunded') {
              setPolling(false);
              return;
            }
          } else if (res.status === 404) {
            setError('Order not found yet. Please check your Account Dashboard.');
          }
        } catch {
          // retry briefly
        }
        await new Promise((r) => setTimeout(r, 1200));
      }
      if (!cancelled) {
        setPolling(false);
      }
    };

    poll();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, checkoutId, getIdToken]);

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
              Sign in to view your purchase status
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
        ) : order?.status === 'paid' ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 mb-3">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Payment Verified • Lifetime Access Active
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1221]">
              Your {SITE_CONFIG.brandName} purchase is confirmed!
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Kairo Lifetime is now linked to your account (
              <strong className="text-[#0B1221]">
                {order.email || user?.email}
              </strong>
              ). No manual license key is required—simply sign in inside the Kairo
              Windows app.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {order.downloadUrl && (
                <a
                  href={order.downloadUrl}
                  download={order.installerFilename || SITE_CONFIG.installerFilename}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3.5 px-6 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition"
                >
                  <WindowsLogo size={15} />
                  Download for Windows (
                  {order.installerFilename || SITE_CONFIG.installerFilename})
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
        ) : (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-bold text-[#1E6BFF] mb-3">
              <Clock className="h-3.5 w-3.5" />
              {polling ? 'Confirming Polar Payment...' : 'Order Processing'}
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              Your order is being processed
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              We are confirming your Polar payment and linking Kairo Lifetime to your
              account. Once confirmed, you can download Kairo and sign in directly on
              Windows.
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
              No manual license key needed. Install {SITE_CONFIG.installerFilename} and
              sign in with your Kairo account email and password.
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
