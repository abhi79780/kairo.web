import { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { X, Menu } from 'lucide-react';
import { KairoAppIcon, KairoMascot, WindowsLogo } from './components/KairoBrand';
import { CheckoutModal } from './components/CheckoutModal';
import {
  DownloadStatusModal,
  type DownloadStatusModalState,
} from './components/DownloadStatusModal';
import { HeroSection } from './components/HeroSection';
import { Demo1ScreenAssistant } from './components/Demo1ScreenAssistant';
import { HowItWorksSection } from './components/HowItWorksSection';
import { Demo2PrivacyShield } from './components/Demo2PrivacyShield';
import { FeatureShowcaseSection } from './components/FeatureShowcaseSection';
import { DocumentSection } from './components/DocumentSection';
import { PricingAndFaqSection } from './components/PricingAndFaqSection';
import { SiteFooter } from './components/SiteFooter';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { LicenseAgreementPage } from './pages/LicenseAgreementPage';
import { ContactPage } from './pages/ContactPage';
import { PurchaseSuccessPage } from './pages/PurchaseSuccessPage';
import { DownloadPage } from './pages/DownloadPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  LOGIN_DOWNLOAD_REDIRECT,
  resolveDownloadAction,
  triggerInstallerDownload,
} from './lib/entitlement';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function HomePage({ onOpenCheckout }: { onOpenCheckout: () => void }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();

  const openCheckout = () => {
    setMobileMenuOpen(false);
    onOpenCheckout();
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B1221]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5">
            <KairoAppIcon size={26} />
            <span className="text-xl font-extrabold tracking-tight text-[#0B1221]">
              Kairo
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-[#0B1221] transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#0B1221] transition">
              How it works
            </a>
            <a href="#privacy" className="hover:text-[#0B1221] transition">
              Privacy
            </a>
            <a href="#pricing" className="hover:text-[#0B1221] transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#0B1221] transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to={user ? '/dashboard' : '/login'}
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B1221] transition"
            >
              {user ? 'Account' : 'Sign In'}
            </Link>

            <button
              type="button"
              onClick={openCheckout}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <WindowsLogo size={14} />
              Download for Windows
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 text-sm font-medium text-slate-700">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              How it works
            </a>
            <a href="#privacy" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              Privacy
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              Pricing
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              FAQ
            </a>
            <Link
              to={user ? '/dashboard' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1 text-[#1E6BFF] font-semibold"
            >
              {user ? 'Account Dashboard' : 'Sign In / Register'}
            </Link>
            <button
              type="button"
              onClick={openCheckout}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] text-white font-semibold py-2.5 text-sm"
            >
              <WindowsLogo size={14} />
              Download for Windows
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <HeroSection onDownloadClick={openCheckout} />
        <Demo1ScreenAssistant />
        <HowItWorksSection />
        <Demo2PrivacyShield />
        <FeatureShowcaseSection />
        <DocumentSection />
        <PricingAndFaqSection onDownloadClick={openCheckout} />

        {/* Bottom CTA Banner */}
        <section className="bg-[#EEF4FF] pb-12 pt-4">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="relative flex flex-col md:flex-row items-center justify-between gap-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm px-6 sm:px-10 py-6 sm:py-7">
              <div className="flex items-center gap-5">
                <div className="shrink-0">
                  <KairoMascot size={82} />
                </div>
                <div className="text-left">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B1221]">
                    Make your screen work smarter.
                  </h2>
                  <p className="mt-1 text-sm sm:text-base text-slate-600">
                    Meet Kairo. Your personal AI assistant for Windows.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCheckout}
                className="shrink-0 inline-flex items-center gap-2.5 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] active:scale-[0.98] text-white font-semibold px-6 py-3.5 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition cursor-pointer"
              >
                <WindowsLogo size={15} />
                Download for Windows
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function AppContent() {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [statusModal, setStatusModal] = useState<DownloadStatusModalState>(null);
  const navigate = useNavigate();
  const {
    user,
    loading: authLoading,
    entitlement,
    entitlementLoading,
    entitlementError,
    refreshEntitlement,
  } = useAuth();

  const handleDownloadAction = useCallback(
    async (forceRefresh = false) => {
      if (authLoading) return;

      if (!user) {
        navigate(LOGIN_DOWNLOAD_REDIRECT);
        return;
      }

      let currentData = entitlement;
      let currentError = entitlementError;

      if (
        forceRefresh ||
        entitlementLoading ||
        (!currentData && !currentError) ||
        Boolean(currentError)
      ) {
        setStatusModal({ mode: 'loading' });
        const result = await refreshEntitlement(forceRefresh || Boolean(currentError));
        currentData = result.data;
        currentError = result.error;
        setStatusModal(null);
      }

      const decision = resolveDownloadAction({
        isSignedIn: true,
        entitlementData: currentData,
        error: currentError,
      });

      if (decision.action === 'redirect_login') {
        navigate(decision.to);
      } else if (decision.action === 'download') {
        triggerInstallerDownload(decision.downloadUrl, decision.filename);
      } else if (decision.action === 'open_checkout') {
        setCheckoutOpen(true);
      } else if (decision.action === 'show_revoked') {
        setStatusModal({ mode: 'revoked' });
      } else if (decision.action === 'show_error') {
        setStatusModal({ mode: 'error', message: decision.message });
      }
    },
    [
      authLoading,
      user,
      entitlement,
      entitlementLoading,
      entitlementError,
      refreshEntitlement,
      navigate,
    ]
  );

  const onDownloadClick = () => {
    void handleDownloadAction(false);
  };

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage onOpenCheckout={onDownloadClick} />} />
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/register" element={<AuthPage initialMode="register" />} />
        <Route path="/forgot-password" element={<AuthPage initialMode="forgot" />} />
        <Route
          path="/dashboard"
          element={<DashboardPage onBuyClick={onDownloadClick} />}
        />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/license-agreement" element={<LicenseAgreementPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/purchase-success" element={<PurchaseSuccessPage />} />
        <Route
          path="/download"
          element={<DownloadPage onBuyClick={onDownloadClick} />}
        />
        <Route path="*" element={<HomePage onOpenCheckout={onDownloadClick} />} />
      </Routes>

      {/* Authenticated Polar.sh Checkout Modal */}
      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />

      {/* Entitlement verification error / loading / revoked modal */}
      <DownloadStatusModal
        state={statusModal}
        onClose={() => setStatusModal(null)}
        onRetry={() => void handleDownloadAction(true)}
      />
    </>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
