import React from 'react';
import { LegalLayout } from '../components/LegalLayout';
import { SITE_CONFIG } from '../config/site';

export const RefundPolicyPage: React.FC = () => {
  return (
    <LegalLayout
      title="Refund Policy"
      subtitle={`Refund eligibility and support process for ${SITE_CONFIG.brandName} purchases.`}
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          1. One-Time Purchase Pricing
        </h2>
        <p>
          The {SITE_CONFIG.productName} is sold as a one-time payment of{' '}
          {SITE_CONFIG.productPrice} {SITE_CONFIG.productCurrency} through Polar.sh, with
          no recurring subscription charges.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          2. Digital Software Delivery
        </h2>
        <p>
          Upon server-side verification of your payment, your license key and Windows
          installer download link are delivered digitally to the email address provided at
          checkout and made available on the purchase confirmation page.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          3. How Customers Request Refunds
        </h2>
        <p>
          To request a refund, please email{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          with the email address used at checkout, your Polar order ID, and a brief
          description of the issue. Refund requests are reviewed and handled in accordance
          with this published policy and applicable consumer protection laws.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          4. Technical Problems and Failed Delivery
        </h2>
        <p>
          If you experience failed delivery of your license key or Windows installer, or a
          verified technical defect that prevents {SITE_CONFIG.brandName} from operating
          on a supported Windows 10 or Windows 11 system and cannot be resolved by
          support, you may request assistance or a refund by contacting{' '}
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
        <h2 className="text-lg font-bold text-[#0B1221]">5. Duplicate Payments</h2>
        <p>
          If you were accidentally charged more than once for the same{' '}
          {SITE_CONFIG.productName} order, contact us with both order references and we
          will promptly verify and refund the duplicate charge.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          6. Unauthorized Transactions
        </h2>
        <p>
          If you suspect an unauthorized or fraudulent transaction was made using your
          payment method, please contact us immediately at{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          and notify your payment provider or Polar.sh so the transaction can be
          investigated.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">7. Refund Processing</h2>
        <p>
          Approved refunds are processed back to the original payment method through
          Polar.sh. When a refund is issued, the associated {SITE_CONFIG.brandName} license
          key is revoked and deactivated so it cannot be used for new activations.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          8. Applicable Consumer Protection Rights
        </h2>
        <p>
          Nothing in this Refund Policy limits or excludes any mandatory statutory refund,
          cancellation, or consumer protection rights that apply to you under the laws of
          your jurisdiction.
        </p>
        <p>
          For refund and billing enquiries, contact:{' '}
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
