import React from 'react';
import { LegalLayout } from '../components/LegalLayout';
import { SITE_CONFIG } from '../config/site';

export const LicenseAgreementPage: React.FC = () => {
  return (
    <LegalLayout
      title="Software License Agreement"
      subtitle={`End-user license terms for the ${SITE_CONFIG.brandName} Windows desktop application.`}
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">1. License Grant</h2>
        <p>
          Subject to your payment of the applicable fee and compliance with this
          Agreement, {SITE_CONFIG.brandName} grants you a personal, non-exclusive,
          non-transferable, revocable license to install and run the{' '}
          {SITE_CONFIG.brandName} Windows desktop application.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          2. Lifetime Access Definition
        </h2>
        <p>
          &quot;Lifetime access&quot; refers to a perpetual, one-time-fee license to use
          the purchased version of {SITE_CONFIG.brandName} on supported Windows systems
          without recurring subscription payments, for as long as the product is
          maintained.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">3. Personal Usage Rights</h2>
        <p>
          Your license authorizes you to use {SITE_CONFIG.brandName} for your own personal
          or individual work on compatible Windows 10 and Windows 11 devices.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          4. Device Activation Conditions
        </h2>
        <p>
          Activation requires a valid, unrevoked license key issued after verified payment.{' '}
          {SITE_CONFIG.deviceActivationPolicy} If you need to transfer or reset an
          activation after changing hardware, contact{' '}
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
          5. Restrictions on Redistribution
        </h2>
        <p>
          You may not sell, resell, rent, lease, lend, sublicense, publish, or
          redistribute the {SITE_CONFIG.brandName} installer, binary files, or your
          license key to any third party.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">
          6. Reverse Engineering Restrictions
        </h2>
        <p>
          Except to the extent expressly permitted by applicable mandatory law, you may not
          reverse engineer, decompile, disassemble, or attempt to extract the source code
          or bypass the licensing mechanisms of {SITE_CONFIG.brandName}.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">7. License Termination</h2>
        <p>
          This license automatically terminates if you breach this Agreement or if the
          underlying purchase is refunded or charged back. Upon termination, you must
          cease using the software and uninstall it from your devices.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">8. Software Ownership</h2>
        <p>
          {SITE_CONFIG.brandName} is licensed, not sold. All title, copyrights, and
          intellectual property rights in the {SITE_CONFIG.brandName} application remain
          with {SITE_CONFIG.brandName}. Any third-party components or models remain the
          property of their respective owners.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B1221]">9. Updates and Support</h2>
        <p>
          Minor updates and compatibility fixes are delivered in accordance with your
          license. For activation or technical support, contact{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="text-[#1E6BFF] font-medium hover:underline"
          >
            {SITE_CONFIG.supportEmail}
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
};
