import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Cpu, HardDrive, ShieldCheck, Wrench } from 'lucide-react';
import { LegalLayout } from '../components/LegalLayout';
import { WindowsLogo } from '../components/KairoBrand';
import { SITE_CONFIG } from '../config/site';
import { useAuth } from '../context/AuthContext';

interface DownloadPageProps {
  onBuyClick: () => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onBuyClick }) => {
  const { user, entitlement } = useAuth();
  const isActive = Boolean(
    user && entitlement?.entitlement === 'active' && entitlement?.hasLifetimeAccess
  );

  return (
    <LegalLayout
      title={`Download ${SITE_CONFIG.brandName} for Windows`}
      subtitle="Native Windows 10 and Windows 11 desktop application."
      onBuyClick={onBuyClick}
    >
      {/* Windows-Only Download Card */}
      <div className="rounded-3xl bg-[#070C18] text-white p-6 sm:p-8 shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#1E6BFF]/20 border border-[#1E6BFF]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#60A5FA] mb-3">
            <WindowsLogo size={12} />
            Windows Desktop Only • v{SITE_CONFIG.appVersion}
          </div>
          <h2 className="text-2xl font-extrabold text-white">
            {SITE_CONFIG.installerFilename}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300 max-w-lg">
            {SITE_CONFIG.productName} ({SITE_CONFIG.productPrice} {SITE_CONFIG.productCurrency}{' '}
            one-time). Requires an active license key issued after Polar.sh checkout.
          </p>
        </div>

        <div className="shrink-0 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onBuyClick}
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold px-6 py-3.5 text-sm shadow-lg transition cursor-pointer"
          >
            <WindowsLogo size={15} />
            {isActive
              ? `Download Kairo (${SITE_CONFIG.installerFilename})`
              : 'Download for Windows'}
          </button>
          <span className="text-[11px] text-slate-400 text-center">
            {isActive ? (
              'Your Kairo Lifetime access is active.'
            ) : (
              <>
                Already purchased?{' '}
                <Link to="/dashboard" className="text-[#60A5FA] hover:underline">
                  Open your Account Dashboard
                </Link>
                .
              </>
            )}
          </span>
        </div>
      </div>

      {/* Installation & Activation Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-6">
          <h3 className="text-base font-bold text-[#0B1221] mb-3">
            Installation Instructions
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
            <li>
              Download <strong>{SITE_CONFIG.installerFilename}</strong> (v
              {SITE_CONFIG.appVersion}) using the secure link from your purchase email.
            </li>
            <li>Double-click <strong>{SITE_CONFIG.installerFilename}</strong> to run the Windows setup wizard.</li>
            <li>
              If Windows SmartScreen prompts you, review the publisher details and
              confirm installation.
            </li>
            <li>Launch {SITE_CONFIG.brandName} from your Desktop or Start Menu.</li>
          </ol>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-6">
          <h3 className="text-base font-bold text-[#0B1221] mb-3">
            Account Activation Instructions
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600">
            <li>Open {SITE_CONFIG.brandName} on your Windows PC after installation.</li>
            <li>Sign in with the Kairo account email and password you used to purchase.</li>
            <li>
              Your Lifetime Access entitlement is verified automatically—no manual
              license key required.
            </li>
            <li>
              Manage linked Windows PCs anytime from your{' '}
              <Link to="/dashboard" className="text-[#1E6BFF] font-medium hover:underline">
                Account Dashboard
              </Link>
              .
            </li>
          </ol>
        </div>
      </div>

      {/* Minimum System Requirements */}
      <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-6">
        <h3 className="text-base font-bold text-[#0B1221] mb-4">
          Minimum System Requirements
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-700">
          <div className="flex items-start gap-2.5">
            <WindowsLogo size={16} className="text-[#1E6BFF] mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-[#0B1221]">Operating System</div>
              <div className="text-xs text-slate-600">Windows 10 or Windows 11 (64-bit)</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Cpu className="h-4 w-4 text-[#1E6BFF] mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-[#0B1221]">Processor &amp; Memory</div>
              <div className="text-xs text-slate-600">64-bit CPU, 4 GB RAM minimum (8 GB recommended)</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <HardDrive className="h-4 w-4 text-[#1E6BFF] mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-[#0B1221]">Storage</div>
              <div className="text-xs text-slate-600">500 MB available disk space</div>
            </div>
          </div>
        </div>
      </div>

      {/* Troubleshooting Guidance */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-[#1E6BFF]" />
          <h3 className="text-base font-bold text-[#0B1221]">Troubleshooting Guidance</h3>
        </div>
        <ul className="space-y-2 text-sm text-slate-600">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#1E6BFF] mt-0.5 shrink-0" />
            <span>
              <strong>Did not receive your email?</strong> Check your spam/promotions
              folder or contact{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-[#1E6BFF] font-medium hover:underline"
              >
                {SITE_CONFIG.supportEmail}
              </a>{' '}
              with your Polar order ID.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1E6BFF] mt-0.5 shrink-0" />
            <span>
              <strong>Download link expired?</strong> Signed download links expire
              periodically for security. Contact{' '}
              <Link to="/contact" className="text-[#1E6BFF] font-medium hover:underline">
                Support
              </Link>{' '}
              with your order email for a fresh link.
            </span>
          </li>
        </ul>
      </div>
    </LegalLayout>
  );
};
