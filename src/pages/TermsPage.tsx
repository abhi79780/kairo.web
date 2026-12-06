import React from 'react';
import { Link } from 'react-router-dom';
import { LegalLayout } from '../components/LegalLayout';
import { SITE_CONFIG } from '../config/site';

export const TermsPage: React.FC = () => {
  return (
    <LegalLayout
      title="Terms of Service"
      subtitle={`Terms governing your access to the ${SITE_CONFIG.brandName} website and Windows desktop software.`}
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">1. Acceptance of Terms</h2>
        <p>
          By accessing {SITE_CONFIG.websiteUrl}, purchasing a license, or installing{' '}
          {SITE_CONFIG.brandName}, you agree to be bound by these Terms of Service. If you
          do not agree to these terms, do not purchase or use the software.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">2. Product Description</h2>
        <p>
          {SITE_CONFIG.brandName} is an AI-powered Windows desktop assistant designed to
          help users understand on-screen content, code, images, and documents, and stay
          hidden during screen sharing using Windows display-affinity behavior.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          3. Eligibility and Account Requirements
        </h2>
        <p>
          You must be legally capable of entering into a binding agreement in your
          jurisdiction to purchase a license. Website account registration is not
          required to purchase; however, you must provide a valid email address during
          Polar.sh checkout to receive your license key and installer link.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">4. Software License</h2>
        <p>
          When you complete a purchase, you are purchasing a license to use the{' '}
          {SITE_CONFIG.brandName} Windows desktop application—not ownership of the
          software itself. Your license is governed by both these Terms and our{' '}
          <Link to="/license-agreement" className="text-[#1E6BFF] font-medium hover:underline">
            Software License Agreement
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          5. Permitted and Prohibited Usage
        </h2>
        <p>
          You may use {SITE_CONFIG.brandName} for lawful personal or professional
          productivity on supported Windows systems. You may not redistribute, resell,
          rent, lease, sublicense, or use the software in violation of applicable laws or
          third-party rights.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">6. Intellectual Property</h2>
        <p>
          {SITE_CONFIG.brandName}, its branding, mascot, user interface, and original
          application code are the intellectual property of {SITE_CONFIG.brandName}. We do
          not claim ownership of any third-party AI models, open-source libraries, or
          external technologies that may be used alongside the software.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">7. Pricing and Payment</h2>
        <p>
          The {SITE_CONFIG.productName} is offered at a one-time price of{' '}
          {SITE_CONFIG.productPrice} {SITE_CONFIG.productCurrency} (plus any applicable
          taxes calculated at checkout). Payments are processed securely by Polar.sh.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          8. Lifetime License Explanation
        </h2>
        <p>
          &quot;Lifetime access&quot; means a non-expiring license to use the purchased
          major version of {SITE_CONFIG.brandName} for Windows without recurring
          subscription fees, for the supported lifetime of the product.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">9. Software Updates</h2>
        <p>
          Updates, bug fixes, and maintenance releases may be provided as part of your
          license. We do not guarantee indefinite feature additions or compatibility with
          future unreleased operating systems.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">10. Local AI Functionality</h2>
        <p>
          {SITE_CONFIG.brandName} includes local AI capabilities that operate on your
          Windows computer. Certain workflows or optional integrations, if enabled by you,
          may depend on external connectivity or third-party services.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">11. Third-Party Services</h2>
        <p>
          Checkout, payment processing, and license entitlement infrastructure are
          provided by Polar.sh. Your use of Polar&apos;s checkout is also subject to
          Polar&apos;s applicable terms.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">12. Warranty Disclaimer</h2>
        <p>
          To the maximum extent permitted by applicable law, {SITE_CONFIG.brandName} is
          provided &quot;as is&quot; and &quot;as available&quot; without warranties of
          any kind, express or implied, including implied warranties of merchantability,
          fitness for a particular purpose, or non-infringement.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">13. Limitation of Liability</h2>
        <p>
          To the fullest extent permitted by law, {SITE_CONFIG.brandName} shall not be
          liable for any indirect, incidental, special, consequential, or punitive damages,
          or loss of data or profits, arising from your use of the software, and aggregate
          liability shall not exceed the amount you paid for the license.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          14. Suspension and Termination
        </h2>
        <p>
          We may suspend or revoke a license key in the event of a verified refund,
          chargeback, fraudulent transaction, or material breach of these Terms or the
          Software License Agreement.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">15. Changes to Terms</h2>
        <p>
          We may update these Terms from time to time by posting the revised version on
          this page with an updated &quot;Last updated&quot; date.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">16. Governing Law</h2>
        <p>
          These Terms are governed by applicable laws without regard to conflict-of-law
          principles, subject to any mandatory consumer protection laws in your country of
          residence.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">17. Contact Information</h2>
        <p>
          Customer support:{' '}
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
