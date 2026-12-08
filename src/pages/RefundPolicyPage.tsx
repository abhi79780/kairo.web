import React from 'react';
import { LegalLayout } from '../components/LegalLayout';
import { SITE_CONFIG } from '../config/site';

export const RefundPolicyPage: React.FC = () => {
  return (
    <LegalLayout
      title="Refund Policy"
      subtitle={`All-sales-final policy and billing terms for ${SITE_CONFIG.brandName} Lifetime License purchases.`}
      lastUpdated="December 8, 2026"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          1. One-Time Purchase
        </h2>
        <p>
          Kairo Lifetime License is offered as a one-time payment of $9.99 USD.
          There are no recurring subscription fees or automatic renewals.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          2. All Sales Are Final
        </h2>
        <p>All purchases of Kairo Lifetime Licenses are considered final.</p>
        <p>
          Due to the digital nature of the product, we generally do not offer
          refunds, exchanges, or cancellations once a purchase has been
          successfully completed.
        </p>
        <p>
          Please carefully review the product description, features, system
          requirements, and compatibility information before purchasing.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          3. No Refunds for Change of Mind
        </h2>
        <p>Refunds are not provided for:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Change of mind after purchasing.</li>
          <li>Deciding that Kairo is no longer needed.</li>
          <li>Failure to use the purchased software.</li>
          <li>Purchasing the product by mistake.</li>
          <li>
            Dissatisfaction with features that were accurately described before
            purchase.
          </li>
          <li>
            Device or operating-system incompatibility where system requirements
            were clearly disclosed before purchase.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          4. Duplicate Payments
        </h2>
        <p>
          If you are accidentally charged multiple times for the same purchase,
          contact:{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
        </p>
        <p>We will investigate and address verified duplicate transactions.</p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          5. Technical Issues and Digital Delivery
        </h2>
        <p>
          If you experience a verified technical problem or fail to receive your
          purchased product, contact our support team.
        </p>
        <p>
          We will investigate the issue and work to resolve it. Any refund or
          other remedy will be handled where required by applicable law.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          6. Unauthorized Transactions
        </h2>
        <p>
          If you believe a payment was made without your authorization, contact:{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
        </p>
        <p>
          You should also notify your payment provider or Polar so the
          transaction can be investigated.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          7. Refunds Required by Law
        </h2>
        <p>
          Nothing in this policy excludes, restricts, or limits any mandatory
          refund, cancellation, or consumer protection rights available under
          applicable laws.
        </p>
        <p>
          Where a refund is legally required, it will be processed through the
          original payment method using Polar, where supported.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          8. License Revocation
        </h2>
        <p>
          Where a refund is successfully issued, the associated Kairo Lifetime
          License will be revoked. Access to paid features and future authorized
          downloads will be disabled.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          9. Contact Information
        </h2>
        <p>For billing questions or purchase assistance:</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
        </p>
        <p>Payment Provider: Polar</p>
      </section>
    </LegalLayout>
  );
};
