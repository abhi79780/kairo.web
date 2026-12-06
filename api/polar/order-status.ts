import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarClient,
  getPolarConfig,
  readStore,
  sendJson,
  writeStore,
} from '../_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const url = new URL(req.url || '/', 'https://localhost');
  const checkoutId = String(url.searchParams.get('checkout_id') || '').trim();

  if (!checkoutId) {
    return sendJson(res, 400, { error: 'checkout_id is required.' });
  }

  const cfg = getPolarConfig();
  const store = await readStore();
  let order = store.orders.find((o) => o.checkoutId === checkoutId);

  // If running on serverless without KV and webhook hit a different instance,
  // verify checkout status directly via Polar's server-side API (never trusting URL params).
  if (!order || order.status === 'pending') {
    const polar = getPolarClient();
    if (polar) {
      try {
        const checkout = (await polar.checkouts.get(checkoutId)) as unknown as {
          id?: string;
          status?: string;
          customer_email?: string;
          customer_id?: string;
          product_id?: string;
        };

        if (checkout?.status === 'succeeded' && checkout.customer_email) {
          const orderId = order?.orderId || `ord_chk_${checkoutId}`;
          const downloadToken = createDownloadToken(orderId, checkout.customer_email);
          if (order) {
            order.orderId = orderId;
            order.email = checkout.customer_email;
            order.status = 'paid';
            order.licenseStatus = 'active';
            order.downloadToken = downloadToken;
          } else {
            order = {
              orderId,
              checkoutId,
              productId: checkout.product_id || cfg.productId,
              customerId: checkout.customer_id || null,
              email: checkout.customer_email,
              status: 'paid',
              amount: 999,
              currency: 'USD',
              licenseKey: null,
              licenseStatus: 'active',
              downloadToken,
              createdAt: new Date().toISOString(),
              paidAt: new Date().toISOString(),
              auditLog: [{ event: 'checkout.verified_api', at: new Date().toISOString() }],
            };
            store.orders.push(order);
          }
          await writeStore(store);
        }
      } catch {
        // leave pending if Polar lookup fails
      }
    }
  }

  if (!order) {
    return sendJson(res, 404, { error: 'Order session not found.' });
  }

  if (order.status === 'refunded' || order.licenseStatus === 'revoked') {
    return sendJson(res, 200, {
      status: 'refunded',
      licenseStatus: 'revoked',
      email: order.email,
      orderId: order.orderId,
    });
  }

  if (order.status !== 'paid' || !order.downloadToken) {
    return sendJson(res, 200, {
      status: 'pending',
      email: order.email,
      message: 'Waiting for Polar.sh webhook confirmation...',
    });
  }

  return sendJson(res, 200, {
    status: 'paid',
    licenseStatus: order.licenseStatus,
    email: order.email,
    orderId: order.orderId,
    installerFilename: cfg.installerFilename,
    downloadUrl: `/api/download?token=${encodeURIComponent(order.downloadToken)}`,
  });
}
