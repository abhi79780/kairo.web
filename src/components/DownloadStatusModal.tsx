import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Loader2, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

export type DownloadStatusModalState =
  | { mode: 'loading' }
  | { mode: 'error'; message: string }
  | { mode: 'revoked' }
  | null;

interface DownloadStatusModalProps {
  state: DownloadStatusModalState;
  onClose: () => void;
  onRetry: () => void;
}

export const DownloadStatusModal: React.FC<DownloadStatusModalProps> = ({
  state,
  onClose,
  onRetry,
}) => {
  if (!state) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-left">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {state.mode === 'loading' ? (
          <div className="py-6 text-center">
            <Loader2 className="h-9 w-9 text-[#1E6BFF] animate-spin mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#0B1221]">
              Verifying Your Kairo Entitlement
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Checking your account access before starting the download...
            </p>
          </div>
        ) : state.mode === 'revoked' ? (
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h3 className="text-xl font-extrabold text-[#0B1221]">
              Access Required — Entitlement Revoked
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your Kairo Lifetime entitlement has been refunded or revoked, so the{' '}
              <code className="font-mono text-xs">{SITE_CONFIG.installerFilename}</code>{' '}
              download is disabled for this account.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              If you believe this is an error, contact{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-[#1E6BFF] font-semibold hover:underline"
              >
                {SITE_CONFIG.supportEmail}
              </a>
              .
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to="/dashboard"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold px-4 py-2.5 text-sm transition"
              >
                Open Account Dashboard
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-sm transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-4">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h3 className="text-xl font-extrabold text-[#0B1221]">
              Unable to Verify Entitlement
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {state.message}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold px-4 py-2.5 text-sm transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Verification
              </button>
              <Link
                to="/dashboard"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2.5 text-sm transition"
              >
                Open Account Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
