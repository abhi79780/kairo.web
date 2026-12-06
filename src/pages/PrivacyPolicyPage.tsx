import React from 'react';
import { LegalLayout } from '../components/LegalLayout';
import { SITE_CONFIG } from '../config/site';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle={`How ${SITE_CONFIG.brandName} collects, uses, and protects your information.`}
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">1. Information We Collect</h2>
        <p>
          When you visit {SITE_CONFIG.websiteUrl}, purchase a {SITE_CONFIG.productName}, or
          contact us for support, we collect only the information necessary to deliver your
          software license, provide customer support, and maintain service reliability.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          2. Email Addresses and Account Information
        </h2>
        <p>
          {SITE_CONFIG.brandName} supports guest checkout without requiring website
          account registration. During checkout, your email address and optional name are
          collected to deliver your purchase receipt, license key, Windows installer link,
          and license-related support.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          3. Payment Processing Through Polar.sh
        </h2>
        <p>
          All payments for {SITE_CONFIG.brandName} are processed through{' '}
          <strong className="text-[#0B1221]">Polar.sh</strong> (&quot;Polar&quot;) via
          Polar&apos;s hosted checkout and payment infrastructure.{' '}
          {SITE_CONFIG.brandName} does <strong className="text-[#0B1221]">not</strong>{' '}
          collect, store, or process your payment card details, bank account numbers, or
          billing credentials directly on our servers. Polar handles payment card
          processing, tax compliance, and fraud prevention under its own privacy policy
          and security standards.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          4. Device and Application Information
        </h2>
        <p>
          When you activate a license in the {SITE_CONFIG.brandName} Windows desktop
          application, basic activation metadata (such as your license key status and
          device activation identifier) may be verified to validate your license
          entitlement. On-screen content analyzed using {SITE_CONFIG.brandName}&apos;s
          local AI capabilities is processed on your Windows device.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          5. Website Analytics and Cookies
        </h2>
        <p>
          Our website uses minimal technical storage (such as browser session storage)
          solely to preserve checkout session references during payment redirection. If
          privacy-respecting analytics or essential cookies are used in the future, they
          will be limited to aggregate performance measurement and essential site
          functionality.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          6. How Customer Information Is Used
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>To verify completed orders via Polar webhooks and issue license keys.</li>
          <li>To send order confirmation emails, license keys, and installer links.</li>
          <li>To process refunds, revocations, or duplicate payment resolutions.</li>
          <li>To respond to technical, billing, and activation support enquiries.</li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">7. Data Storage and Security</h2>
        <p>
          Order records, license keys, and download tokens are protected using
          cryptographic webhook signature verification and signed download tokens. We
          implement reasonable administrative and technical safeguards to protect stored
          purchase records against unauthorized access.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          8. Third-Party Service Providers
        </h2>
        <p>
          We rely on trusted infrastructure providers strictly as needed to operate our
          service, including Polar.sh for checkout, merchant-of-record payment processing,
          and licensing, as well as website hosting and transactional email delivery
          providers.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">9. Data Retention</h2>
        <p>
          We retain order and license entitlement records for as long as necessary to
          honor your lifetime software license, maintain accounting and audit records, and
          comply with legal obligations.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">10. Customer Privacy Rights</h2>
        <p>
          Depending on your jurisdiction, you may have the right to request access to,
          correction of, or deletion of your personal data, or to object to certain
          processing activities. You may exercise these rights by contacting us at{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          11. International Data Transfers
        </h2>
        <p>
          Because our hosting and payment infrastructure (including Polar.sh) operate
          globally, your email address and order metadata may be processed in jurisdictions
          outside your country of residence with appropriate contractual or statutory
          safeguards.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">12. Contact Information</h2>
        <p>
          Privacy enquiries:{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
        </p>
      </section>
    </LegalLayout>
  );
};
