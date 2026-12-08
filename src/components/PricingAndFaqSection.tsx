import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, Layers, Tag } from 'lucide-react';
import { WindowsLogo } from './KairoBrand';

interface PricingAndFaqSectionProps {
  onDownloadClick: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'What is Kairo?',
    a: 'Kairo is a fast, private Windows desktop AI assistant that sees what is on your screen and helps you understand documents, code, images, and open apps.',
  },
  {
    q: 'Does it work offline?',
    a: 'Yes. Kairo includes local AI capabilities so you can get on-device assistance without requiring a constant internet connection.',
  },
  {
    q: 'How does screen understanding work?',
    a: 'When you ask a question, Kairo reads the active window or screen context on your Windows desktop and gives you a concise, accurate answer in its floating chat.',
  },
  {
    q: 'Can Kairo hide during screen sharing?',
    a: 'Yes. Using Windows display-affinity exclusion, Kairo stays visible on your own screen while remaining completely hidden from screen shares and recordings.',
  },
  {
    q: 'Which Windows versions are supported?',
    a: 'Kairo is built natively for Windows 10 and Windows 11 (64-bit) desktop systems.',
  },
  {
    q: 'How do I download Kairo?',
    a: 'Click any "Download for Windows" or "Get Kairo" button on this page to download the Windows desktop installer.',
  },
  {
    q: 'How does lifetime access work?',
    a: 'Pay $9.99 once for lifetime access to Kairo on Windows, including all current features and future updates as per your license — no recurring subscription.',
  },
];

export const PricingAndFaqSection: React.FC<PricingAndFaqSectionProps> = ({
  onDownloadClick,
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="pricing" className="bg-gradient-to-b from-white via-[#F5F9FF] to-[#EEF4FF] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* 3-Column Value Props Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-12 mb-12 border-b border-slate-200/80">
          <div className="flex items-start gap-3.5 text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E6BFF]">
              <WindowsLogo size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0B1221]">Built for Windows</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                A native assistant for your Windows workflow.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E6BFF]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0B1221]">Local AI capabilities</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Run with on-device AI for faster, more private help.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#1E6BFF]">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0B1221]">One-time purchase</h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Get lifetime access with a single payment.
              </p>
            </div>
          </div>
        </div>

        {/* Pricing Card + FAQ Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Pricing Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.08)] p-7 sm:p-8 text-center">
              <span className="inline-flex items-center rounded-full bg-[#EAF2FF] px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#1E6BFF]">
                Lifetime Access
              </span>

              <div className="mt-4 text-5xl font-extrabold tracking-tight text-[#0B1221]">
                $9.99
              </div>
              <div className="mt-1 text-sm font-medium text-slate-500">
                One-time payment
              </div>

              <ul className="mt-6 space-y-3 text-left max-w-[260px] mx-auto">
                {[
                  'All current features',
                  'Lifetime access',
                  'Future updates (as per license)',
                  'Windows desktop application',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF2FF] text-[#1E6BFF]">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-xl bg-[#F8FAFF] border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed text-left">
                One-time payment. Lifetime access. No recurring charges. All
                sales are final, subject to applicable consumer protection laws.{' '}
                <Link
                  to="/refund-policy"
                  className="font-semibold text-[#1E6BFF] hover:underline"
                >
                  Refund Policy
                </Link>
              </div>

              <button
                type="button"
                onClick={onDownloadClick}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] active:scale-[0.99] text-white font-semibold py-3.5 px-5 text-sm shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition cursor-pointer"
              >
                <WindowsLogo size={15} />
                Buy Kairo — $9.99
              </button>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div id="faq" className="lg:col-span-7 text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B1221] mb-5">
              Frequently Asked Questions
            </h2>

            <div className="divide-y divide-slate-200/80 rounded-2xl bg-white/80 border border-slate-200/80 px-5">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.q} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#0B1221] hover:text-[#1E6BFF] transition cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#1E6BFF]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <p className="pt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
