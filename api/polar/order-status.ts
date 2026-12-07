import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarClient,
  getPolarConfig,
  sendJson,
} from '../_lib/polar.js';
import {
  getAdminDb,
  getFirebaseInitError,
  sendUnauthorized,
  verifyFirebaseRequest,
} from '../_lib/firebaseAdmin.js';
import {
  getUserEntitlement,
  grantLifetimeEntitlement,
} from '../_lib/entitlements.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    const user = await verifyFirebaseRequest(req);
    const fbError = getFirebaseInitError();
    if (fbError) {
      return sendJson(res, 500, { error: fbError });
    }
    if (!user) {
      return sendUnauthorized(res);
    }
    if (!(await getAdminDb())) {
      return sendJson(res, 503, { error: 'Firestore database is not configured.' });
    }

  const url = new URL(req.url || '/', 'https://localhost');
  const checkoutId = String(url.searchParams.get('checkout_id') || '').trim();

  const cfg = getPolarConfig();
  let entitlement = await getUserEntitlement(user.uid, user.email);

  // If webhook hasn't arrived yet and checkout_id is provided, verify directly with Polar API
  if (entitlement.entitlement === 'none' && checkoutId) {
    const polar = await getPolarClient();
    if (polar) {
      try {
        const checkout = (await polar.checkouts.get(checkoutId)) as unknown as {
          id?: string;
          status?: string;
          customer_email?: string;
          customer_id?: string;
          external_customer_id?: string;
          product_id?: string;
          metadata?: { firebase_uid?: string };
        };

        const checkoutUid =
          checkout?.metadata?.firebase_uid || checkout?.external_customer_id;

        if (checkout?.status === 'succeeded' && checkoutUid === user.uid) {
          await grantLifetimeEntitlement({
            uid: user.uid,
            email: user.email || checkout.customer_email || '',
            orderId: `ord_chk_${checkoutId}`,
            checkoutId,
            customerId: checkout.customer_id || null,
            productId: checkout.product_id || cfg.productId,
            amount: 999,
            currency: 'USD',
          });
          entitlement = await getUserEntitlement(user.uid, user.email);
        }
      } catch {
        // leave pending if Polar lookup fails
      }
    }
  }

  if (entitlement.entitlement === 'revoked') {
    return sendJson(res, 200, {
      status: 'refunded',
      entitlement: 'revoked',
      email: entitlement.email,
      orderId: entitlement.polarOrderId,
    });
  }

  if (entitlement.entitlement !== 'active') {
    return sendJson(res, 200, {
      status: 'pending',
      entitlement: 'none',
      email: entitlement.email,
      message: 'Waiting for Polar.sh payment confirmation...',
    });
  }

  const downloadToken = createDownloadToken(
    entitlement.polarOrderId || `ord_${user.uid}`,
    entitlement.email,
    user.uid
  );

  return sendJson(res, 200, {
    status: 'paid',
    entitlement: 'active',
    email: entitlement.email,
    orderId: entitlement.polarOrderId,
    installerFilename: cfg.installerFilename,
    downloadUrl: `/api/download?token=${encodeURIComponent(downloadToken)}`,
  });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    return sendJson(res, 500, { error: `Order status error: ${msg}` });
  }
}
