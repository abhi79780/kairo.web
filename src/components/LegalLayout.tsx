import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { KairoAppIcon, WindowsLogo } from './KairoBrand';
import { SiteFooter } from './SiteFooter';
import { SITE_CONFIG } from '../config/site';
import { useAuth } from '../context/AuthContext';

interface LegalLayoutProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  children: React.ReactNode;
  onBuyClick?: () => void;
}

export const LegalLayout: React.FC<LegalLayoutProps> = ({
  title,
  subtitle,
  lastUpdated = SITE_CONFIG.lastUpdated,
  children,
  onBuyClick,
}) => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B1221]">
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <KairoAppIcon size={26} />
            <span className="text-xl font-extrabold tracking-tight text-[#0B1221]">
              {SITE_CONFIG.brandName}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="/#features" className="hover:text-[#0B1221] transition">
              Features
            </a>
            <a href="/#how-it-works" className="hover:text-[#0B1221] transition">
              How it works
            </a>
            <a href="/#privacy" className="hover:text-[#0B1221] transition">
              Privacy
            </a>
            <a href="/#pricing" className="hover:text-[#0B1221] transition">
              Pricing
            </a>
            <Link to="/download" className="hover:text-[#0B1221] transition">
              Download
            </Link>
            <Link to={user ? '/dashboard' : '/login'} className="hover:text-[#0B1221] transition">
              {user ? 'Account' : 'Sign In'}
            </Link>
          </nav>

          {onBuyClick ? (
            <button
              type="button"
              onClick={onBuyClick}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <WindowsLogo size={14} />
              Buy Kairo — {SITE_CONFIG.productPrice}
            </button>
          ) : (
            <Link
              to="/download"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm transition"
            >
              <WindowsLogo size={14} />
              Download for Windows
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 bg-gradient-to-b from-[#F4F8FF] via-white to-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 text-left">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6BFF] hover:underline mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {SITE_CONFIG.brandName} Home
          </Link>

          <div className="border-b border-slate-200 pb-6 mb-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B1221]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2.5 text-base text-slate-600 leading-relaxed">{subtitle}</p>
            )}
            <p className="mt-3 text-xs font-medium text-slate-400">
              Last updated: {lastUpdated}
            </p>
          </div>

          <div className="space-y-8 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
            {children}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
