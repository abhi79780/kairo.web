import React from 'react';
import { Mail, KeyRound, CreditCard, MessageSquare } from 'lucide-react';
import { LegalLayout } from '../components/LegalLayout';
import { XLogoIcon } from '../components/SiteFooter';
import { SITE_CONFIG } from '../config/site';

export const ContactPage: React.FC = () => {
  const topics = [
    {
      icon: <Mail className="h-5 w-5 text-[#1E6BFF]" />,
      title: 'Customer Support',
      description: 'Questions about Kairo for Windows, installation, or your order.',
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-[#1E6BFF]" />,
      title: 'General Enquiries',
      description: 'General questions, feedback, and business correspondence.',
    },
    {
      icon: <CreditCard className="h-5 w-5 text-[#1E6BFF]" />,
      title: 'Billing Support',
      description: 'Payment receipts, duplicate charges, or refund requests via Polar.sh.',
    },
    {
      icon: <KeyRound className="h-5 w-5 text-[#1E6BFF]" />,
      title: 'License Activation Support',
      description: 'Help locating your license key or activating Kairo on Windows.',
    },
  ];

  return (
    <LegalLayout
      title={`Contact ${SITE_CONFIG.officialBrand}`}
      subtitle="Reach our team directly for customer support, billing, licensing, or general enquiries."
    >
      <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#1E6BFF]">
            Official Support Email
          </div>
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="mt-1 inline-block text-xl font-extrabold text-[#0B1221] hover:text-[#1E6BFF] transition"
          >
            {SITE_CONFIG.supportEmail}
          </a>
          <p className="mt-1 text-xs text-slate-600">
            Please include your checkout email address or Polar order ID for faster assistance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold px-5 py-3 text-sm shadow-sm transition"
          >
            <Mail className="h-4 w-4" />
            Email Support
          </a>
          <a
            href={SITE_CONFIG.xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1221] font-semibold px-4 py-3 text-sm shadow-2xs transition"
          >
            <XLogoIcon className="h-4 w-4" />
            <span>{SITE_CONFIG.xHandle}</span>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {topics.map((topic) => (
          <div
            key={topic.title}
            className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs"
          >
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FF] mb-3">
              {topic.icon}
            </div>
            <h2 className="text-base font-bold text-[#0B1221]">{topic.title}</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {topic.description}
            </p>
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}?subject=${encodeURIComponent(topic.title)}`}
              className="mt-3 inline-block text-xs font-semibold text-[#1E6BFF] hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#0B1221]">
            <XLogoIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0B1221]">Official X</h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Follow product updates and announcements from {SITE_CONFIG.officialBrand}.
            </p>
          </div>
        </div>
        <a
          href={SITE_CONFIG.xUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E6BFF] hover:underline"
        >
          <span>{SITE_CONFIG.xHandle}</span>
        </a>
      </div>
    </LegalLayout>
  );
};
