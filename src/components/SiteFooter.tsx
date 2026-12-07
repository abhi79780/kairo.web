import React from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { KairoAppIcon } from './KairoBrand';
import { SITE_CONFIG } from '../config/site';

export const XLogoIcon: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const SiteFooter: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200/80 py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-200/70">
          {/* Brand & Official Contact */}
          <div className="md:col-span-4 text-left">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <KairoAppIcon size={24} />
              <span className="text-lg font-extrabold tracking-tight text-[#0B1221]">
                {SITE_CONFIG.brandName}
              </span>
            </Link>
            <p className="mt-2.5 text-xs text-slate-500 max-w-xs leading-relaxed">
              {SITE_CONFIG.officialBrand} — {SITE_CONFIG.tagline} for Windows 10 and
              Windows 11.
            </p>

            {/* Official Contact Section */}
            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#1E6BFF] shrink-0" />
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="hover:text-[#1E6BFF] font-medium transition"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={SITE_CONFIG.xUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Kairo AI on X"
                  className="inline-flex items-center gap-2 text-slate-600 hover:text-[#1E6BFF] font-medium transition"
                >
                  <XLogoIcon className="h-3.5 w-3.5 text-[#0B1221]" />
                  <span>{SITE_CONFIG.xHandle}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs text-slate-600 text-left">
            <div className="space-y-2">
              <div className="font-bold text-[#0B1221] uppercase tracking-wider text-[11px] mb-2.5">
                Product
              </div>
              <a href="/#features" className="block hover:text-[#1E6BFF] transition">
                Features
              </a>
              <a href="/#how-it-works" className="block hover:text-[#1E6BFF] transition">
                How it works
              </a>
              <Link to="/download" className="block hover:text-[#1E6BFF] transition">
                Download Kairo
              </Link>
              <a href="/#pricing" className="block hover:text-[#1E6BFF] transition">
                Pricing
              </a>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[#0B1221] uppercase tracking-wider text-[11px] mb-2.5">
                Company
              </div>
              <a href="/#demo" className="block hover:text-[#1E6BFF] transition">
                About Kairo
              </a>
              <Link to="/dashboard" className="block hover:text-[#1E6BFF] transition">
                Account Dashboard
              </Link>
              <Link to="/contact" className="block hover:text-[#1E6BFF] transition">
                Contact
              </Link>
              <a
                href={SITE_CONFIG.xUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#1E6BFF] transition"
              >
                <XLogoIcon className="h-3 w-3" />
                <span>{SITE_CONFIG.xHandle}</span>
              </a>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[#0B1221] uppercase tracking-wider text-[11px] mb-2.5">
                Legal
              </div>
              <Link to="/privacy-policy" className="block hover:text-[#1E6BFF] transition">
                Privacy Policy
              </Link>
              <Link to="/terms" className="block hover:text-[#1E6BFF] transition">
                Terms of Service
              </Link>
              <Link to="/refund-policy" className="block hover:text-[#1E6BFF] transition">
                Refund Policy
              </Link>
              <Link to="/license-agreement" className="block hover:text-[#1E6BFF] transition">
                Software License Agreement
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 {SITE_CONFIG.brandName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="text-[#1E6BFF] hover:underline font-medium"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            <a
              href={SITE_CONFIG.xUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Kairo AI on X"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-[#0B1221] transition"
            >
              <XLogoIcon className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
