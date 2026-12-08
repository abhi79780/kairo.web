import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarBaseUrl,
  getPolarClient,
  getPolarConfig,
  getRequestOrigin,
  readJsonBody,
  sendJson,
} from '../_lib/polar.js';
import {
  getFirebaseInitError,
  sendUnauthorized,
  verifyFirebaseRequest,
} from '../_lib/firebaseAdmin.js';
import { getUserEntitlement } from '../_lib/entitlements.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    // Require authenticated Firebase user (never trust frontend-supplied UID)
    const user = await verifyFirebaseRequest(req);
    const fbError = getFirebaseInitError();
    if (fbError) {
      return sendJson(res, 500, { error: fbError });
    }
    if (!user) {
      return sendUnauthorized(res, 'Please sign in to your Kairo account before purchasing.');
    }

    let body: { name?: string } = {};
    try {
      body = await readJsonBody<{ name?: string }>(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }

    // Prevent duplicate purchase if account already owns Kairo Lifetime
    const current = await getUserEntitlement(user.uid, user.email);
    if (current.entitlement === 'active') {
      return sendJson(res, 409, {
        error: 'Your account already has an active Kairo Lifetime entitlement.',
      });
    }

    const cfg = getPolarConfig();
    const polar = await getPolarClient();

    console.info('[Polar Checkout] Config diagnostics:', {
      environment: cfg.server,
      tokenConfigured: Boolean(cfg.accessToken),
      productIdConfigured: Boolean(cfg.productId),
      uid: user.uid,
    });

    if (!polar || cfg.missingCheckoutVars.length > 0) {
      return sendJson(res, 500, {
        error: `Missing required Polar ${cfg.server} environment variable(s): ${cfg.missingCheckoutVars.join(', ')}.`,
      });
    }

    const productEndpoint = `${getPolarBaseUrl(cfg.server)}/v1/products/${cfg.productId}`;
    try {
      const product = (await polar.products.get(cfg.productId)) as unknown as {
        id?: string;
        is_archived?: boolean;
      };
      if (product?.is_archived) {
        return sendJson(res, 400, {
          error: `Polar ${cfg.server} product (${cfg.productId}) is archived.`,
        });
      }
    } catch (prodErr: unknown) {
      const pErr = prodErr as {
        statusCode?: number;
        status?: number;
        error?: string;
        detail?: unknown;
        body?: unknown;
        message?: string;
        name?: string;
      };
      const statusCode = pErr?.statusCode || pErr?.status || 502;
      const rawBody = pErr?.body ?? pErr?.detail ?? pErr?.message ?? 'Unknown Polar error';
      const safeDetail = (
        typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody)
      ).slice(0, 400);

      console.error('[Polar Checkout] Product verification failed:', {
        environment: cfg.server,
        endpoint: productEndpoint,
        statusCode,
        productId: cfg.productId,
        tokenConfigured: Boolean(cfg.accessToken),
        errorCode: pErr?.error || pErr?.name || null,
        detail: safeDetail,
      });

      return sendJson(res, 502, {
        error: `Polar ${cfg.server} product verification failed (HTTP ${statusCode}): ${safeDetail}`,
      });
    }

    const origin = getRequestOrigin(req);
    const successUrl =
      cfg.successUrl || `${origin}/purchase-success?checkout_id={CHECKOUT_ID}`;
    const name = String(body.name || '').trim();

    try {
      const checkout = await polar.checkouts.create({
        products: [cfg.productId],
        success_url: successUrl,
        return_url: origin,
        external_customer_id: user.uid,
        customer_email: user.email,
        ...(name ? { customer_name: name } : {}),
        metadata: {
          firebase_uid: user.uid,
          product: 'kairo_lifetime_license',
          environment: cfg.server,
        },
      });

      console.info('[Polar Checkout] Session created for authenticated user:', {
        environment: cfg.server,
        checkoutId: checkout.id,
        uid: user.uid,
      });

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
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[Polar Checkout] Unhandled error:', msg);
    return sendJson(res, 500, { error: `Checkout server error: ${msg}` });
  }
}
