import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Mail, AlertCircle } from 'lucide-react';
import { LegalLayout } from '../components/LegalLayout';
import { KairoAppIcon, KairoMascot, WindowsLogo } from '../components/KairoBrand';
import { SITE_CONFIG } from '../config/site';

interface OrderStatusResponse {
  status: 'pending' | 'paid' | 'refunded';
  licenseStatus?: string;
  email?: string;
  orderId?: string;
  installerFilename?: string;
  downloadUrl?: string;
  message?: string;
}

export const PurchaseSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const checkoutId =
    searchParams.get('checkout_id') ||
    sessionStorage.getItem('kairo_polar_checkout_id') ||
    '';

  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [polling, setPolling] = useState<boolean>(Boolean(checkoutId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!checkoutId) {
      setPolling(false);
      return;
    }

    let cancelled = false;

    const poll = async () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        if (cancelled) return;
        try {
          const res = await fetch(
            `/api/polar/order-status?checkout_id=${encodeURIComponent(checkoutId)}`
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
            setError('Order reference not found. Please check your confirmation email.');
            setPolling(false);
            return;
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
  }, [checkoutId]);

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

        {order?.status === 'refunded' ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800 mb-3">
              <AlertCircle className="h-3.5 w-3.5" />
              Order Refunded
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              This order has been refunded
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              The license associated with this order has been revoked. If you believe this
              is an error, please contact{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-[#1E6BFF] font-semibold hover:underline"
              >
                {SITE_CONFIG.supportEmail}
              </a>
              .
            </p>
          </div>
        ) : order?.status === 'paid' ? (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 mb-3">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Payment Verified • Lifetime Access
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1221]">
              Your {SITE_CONFIG.brandName} purchase is confirmed!
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Your order is complete and your license key has been sent to{' '}
              <strong className="text-[#0B1221]">
                {order.email || 'your registered email address'}
              </strong>
              . Please check your inbox (and spam folder) for your license key and receipt.
            </p>

            {order.downloadUrl && (
              <div className="mt-6">
                <a
                  href={order.downloadUrl}
                  download={order.installerFilename || SITE_CONFIG.installerFilename}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3.5 px-6 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition"
                >
                  <WindowsLogo size={15} />
                  Download for Windows (
                  {order.installerFilename || SITE_CONFIG.installerFilename})
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-bold text-[#1E6BFF] mb-3">
              <Clock className="h-3.5 w-3.5" />
              {polling ? 'Confirming Payment Webhook...' : 'Order Processing'}
            </div>
            <h2 className="text-2xl font-extrabold text-[#0B1221]">
              Your order is being processed
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              We are waiting for Polar.sh to finalize payment verification. Once
              verified, your license key and Windows installer link will be sent directly
              to your registered email address.
            </p>
            {error && (
              <p className="mt-3 text-xs text-rose-600 font-medium">{error}</p>
            )}
          </div>
        )}

        {/* Email & Activation Instructions */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
          <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1221] mb-1.5">
              <Mail className="h-4 w-4 text-[#1E6BFF]" />
              Check Your Registered Email
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your unique license key is delivered exclusively by email after Polar
              webhook confirmation—never from URL parameters.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1221] mb-1.5">
              <WindowsLogo size={13} className="text-[#1E6BFF]" />
              License Activation Steps
            </div>
            <ol className="text-xs text-slate-600 list-decimal list-inside space-y-0.5">
              <li>Extract all files from {SITE_CONFIG.installerFilename} into a folder.</li>
              <li>Run KairoSetup-1.00.exe on Windows 10/11 and enter your license key.</li>
            </ol>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <Link to="/download" className="text-[#1E6BFF] font-semibold hover:underline">
            Windows Download &amp; System Requirements
          </Link>
          <span>•</span>
          <Link to="/refund-policy" className="hover:text-[#0B1221]">
            Refund Policy
          </Link>
          <span>•</span>
          <Link to="/license-agreement" className="hover:text-[#0B1221]">
            Software License Agreement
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
