import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarClient,
  getPolarConfig,
  getRequestOrigin,
  readJsonBody,
  readStore,
  sendJson,
  writeStore,
} from '../_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body: { email?: string; name?: string } = {};
  try {
    body = await readJsonBody<{ email?: string; name?: string }>(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim();

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  }

  const cfg = getPolarConfig();
  const polar = getPolarClient();

  if (!polar || !cfg.productId) {
    return sendJson(res, 500, {
      error: 'Polar checkout is not configured on the server.',
    });
  }

  const origin = getRequestOrigin(req);
  const successUrl =
    cfg.successUrl || `${origin}/purchase-success?checkout_id={CHECKOUT_ID}`;

  try {
    const checkout = await polar.checkouts.create({
      products: [cfg.productId],
      success_url: successUrl,
      ...(email ? { customer_email: email } : {}),
      ...(name ? { customer_name: name } : {}),
      metadata: {
        product: 'kairo_lifetime_license',
      },
    });

    const store = await readStore();
    store.orders.push({
      orderId: null,
      checkoutId: checkout.id,
      productId: cfg.productId,
      email: email || null,
      status: 'pending',
      amount: 999,
      currency: 'USD',
      licenseKey: null,
      licenseStatus: 'pending',
      downloadToken: null,
      createdAt: new Date().toISOString(),
      auditLog: [{ event: 'checkout.created', at: new Date().toISOString() }],
    });
    await writeStore(store);

    return sendJson(res, 200, {
      mode: 'polar',
      checkoutId: checkout.id,
      checkoutUrl: checkout.url,
    });
  } catch (err) {
    console.error('[Polar Checkout] Failed:', err);
    return sendJson(res, 502, {
      error: 'Unable to create Polar checkout session. Please try again.',
    });
  }
}
