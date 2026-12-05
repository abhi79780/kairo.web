import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { X, Menu } from 'lucide-react';
import { KairoAppIcon, KairoMascot, WindowsLogo } from './components/KairoBrand';
import { CheckoutModal } from './components/CheckoutModal';
import { HeroSection } from './components/HeroSection';
import { Demo1ScreenAssistant } from './components/Demo1ScreenAssistant';
import { HowItWorksSection } from './components/HowItWorksSection';
import { Demo2PrivacyShield } from './components/Demo2PrivacyShield';
import { FeatureShowcaseSection } from './components/FeatureShowcaseSection';
import { DocumentSection } from './components/DocumentSection';
import { PricingAndFaqSection } from './components/PricingAndFaqSection';

export function App() {
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') === 'return' || params.get('payment_id')) {
      setDownloadModalOpen(true);
    }
  }, []);

  const openDownload = () => {
    setDownloadModalOpen(true);
    setMobileMenuOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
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
              <button
                type="button"
                onClick={openDownload}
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
              <button
                type="button"
                onClick={openDownload}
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
          <HeroSection onDownloadClick={openDownload} />
          <Demo1ScreenAssistant />
          <HowItWorksSection />
          <Demo2PrivacyShield />
          <FeatureShowcaseSection />
          <DocumentSection />
          <PricingAndFaqSection onDownloadClick={openDownload} />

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
                  onClick={openDownload}
                  className="shrink-0 inline-flex items-center gap-2.5 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] active:scale-[0.98] text-white font-semibold px-6 py-3.5 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition cursor-pointer"
                >
                  <WindowsLogo size={15} />
                  Download for Windows
                </button>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200/80 py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="flex items-center gap-3">
              <KairoAppIcon size={22} />
              <span className="text-base font-extrabold text-[#0B1221]">Kairo</span>
              <span className="text-slate-300">|</span>
              <span className="text-xs text-slate-500">Your Screen AI Assistant</span>
            </div>

            <div className="grid grid-cols-3 gap-8 sm:gap-14 text-xs text-slate-600">
              <div className="space-y-1.5">
                <div className="font-bold text-[#0B1221] mb-2">Product</div>
                <a href="#features" className="block hover:text-[#1E6BFF]">
                  Features
                </a>
                <a href="#how-it-works" className="block hover:text-[#1E6BFF]">
                  How it works
                </a>
                <a href="#pricing" className="block hover:text-[#1E6BFF]">
                  Pricing
                </a>
              </div>
              <div className="space-y-1.5">
                <div className="font-bold text-[#0B1221] mb-2">Support</div>
                <a href="#faq" className="block hover:text-[#1E6BFF]">
                  FAQ
                </a>
                <a href="#demo" className="block hover:text-[#1E6BFF]">
                  Interactive Demo
                </a>
              </div>
              <div className="space-y-1.5">
                <div className="font-bold text-[#0B1221] mb-2">Legal</div>
                <a href="#privacy" className="block hover:text-[#1E6BFF]">
                  Privacy Policy
                </a>
                <a href="#pricing" className="block hover:text-[#1E6BFF]">
                  Terms of Service
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3 text-slate-500">
              <a
                href="#demo"
                aria-label="GitHub"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:border-slate-300 hover:text-[#0B1221] transition"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              </a>
              <a
                href="#demo"
                aria-label="X"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:border-slate-300 hover:text-[#0B1221] transition"
              >
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="#demo"
                aria-label="YouTube"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:border-slate-300 hover:text-[#0B1221] transition"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>
          </div>
        </footer>

        {/* Dodo Payments Guest Checkout & Purchase Confirmation Modal */}
        <CheckoutModal
          open={downloadModalOpen}
          onClose={() => setDownloadModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
