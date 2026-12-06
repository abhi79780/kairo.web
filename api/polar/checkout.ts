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

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendJson(res, 400, { error: 'Please enter a valid email address.' });
  }

  const cfg = getPolarConfig();
  const polar = getPolarClient();

  console.info('[Polar Checkout] Config diagnostics:', {
    environment: cfg.server,
    tokenConfigured: Boolean(cfg.accessToken),
    productIdConfigured: Boolean(cfg.productId),
    missingVars: cfg.missingCheckoutVars,
  });

  if (!polar || cfg.missingCheckoutVars.length > 0) {
    return sendJson(res, 500, {
      error: `Missing required Polar ${cfg.server} environment variable(s): ${cfg.missingCheckoutVars.join(', ')}.`,
    });
  }

  // Verify the selected product ID belongs to the active Polar organization
  try {
    const product = (await polar.products.get(cfg.productId)) as unknown as {
      id?: string;
      name?: string;
      organization_id?: string;
      is_archived?: boolean;
      is_recurring?: boolean;
    };

    if (product?.is_archived) {
      return sendJson(res, 400, {
        error: `Polar ${cfg.server} product (${cfg.productId}) is archived and cannot be purchased.`,
      });
    }

    console.info('[Polar Checkout] Verified product:', {
      environment: cfg.server,
      productId: product?.id || cfg.productId,
      organizationId: product?.organization_id || null,
      isRecurring: Boolean(product?.is_recurring),
    });
  } catch (prodErr: unknown) {
    const pErr = prodErr as { statusCode?: number; status?: number; message?: string };
    const statusCode = pErr?.statusCode || pErr?.status || 502;
    console.error('[Polar Checkout] Product verification failed:', {
      environment: cfg.server,
      statusCode,
      productId: cfg.productId,
    });
    return sendJson(res, 502, {
      error: `Polar ${cfg.server} product verification failed (HTTP ${statusCode}): confirm POLAR_${
        cfg.server === 'sandbox' ? 'SANDBOX_' : ''
      }PRODUCT_ID belongs to the ${cfg.server} organization for your access token.`,
    });
  }

  const origin = getRequestOrigin(req);
  const successUrl =
    cfg.successUrl || `${origin}/purchase-success?checkout_id={CHECKOUT_ID}`;
  const returnUrl = origin;

  try {
    const checkout = await polar.checkouts.create({
      products: [cfg.productId],
      success_url: successUrl,
      return_url: returnUrl,
      customer_email: email,
      ...(name ? { customer_name: name } : {}),
      metadata: {
        product: 'kairo_lifetime_license',
        environment: cfg.server,
      },
    });

    console.info('[Polar Checkout] Session created:', {
      environment: cfg.server,
      checkoutId: checkout.id,
      status: checkout.status,
    });

    const store = await readStore();
    store.orders.push({
      orderId: null,
      checkoutId: checkout.id,
      productId: cfg.productId,
      email,
      status: 'pending',
      amount: 999,
      currency: 'USD',
      licenseKey: null,
      licenseStatus: 'pending',
      downloadToken: null,
      createdAt: new Date().toISOString(),
      auditLog: [{ event: `checkout.created.${cfg.server}`, at: new Date().toISOString() }],
    });
    await writeStore(store);

    return sendJson(res, 200, {
      mode: 'polar',
      environment: cfg.server,
      checkoutId: checkout.id,
      checkoutUrl: checkout.url,
    });
  } catch (err: unknown) {
    const apiErr = err as {
      statusCode?: number;
      status?: number;
      body?: string;
      message?: string;
    };
    const statusCode = apiErr?.statusCode || apiErr?.status || 502;
    const rawDetail = apiErr?.body || apiErr?.message || 'Unknown Polar API error';
    const safeDetail =
      typeof rawDetail === 'string'
        ? rawDetail.slice(0, 300)
        : JSON.stringify(rawDetail).slice(0, 300);

    console.error('[Polar Checkout] API failure:', {
      environment: cfg.server,
      statusCode,
      detail: safeDetail,
    });

    return sendJson(res, 502, {
      error: `Polar ${cfg.server} checkout failed (HTTP ${statusCode}): ${safeDetail}`,
    });
  }
}
