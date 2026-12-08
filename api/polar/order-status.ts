import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarConfig,
  sendJson,
} from '../_lib/polar.js';
import {
  getAdminDb,
  getFirebaseInitError,
  sendUnauthorized,
  verifyFirebaseRequest,
} from '../_lib/firebaseAdmin.js';
import { reconcilePolarOrderForUser } from '../_lib/reconcile.js';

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

    const requestId = crypto.randomUUID().slice(0, 8);
    const url = new URL(req.url || '/', 'https://localhost');
    const checkoutId = String(url.searchParams.get('checkout_id') || '').trim();

    const cfg = getPolarConfig();
    const { reconciled, entitlement, polarError, errorCode } =
      await reconcilePolarOrderForUser({
        uid: user.uid,
        email: user.email,
        checkoutId,
        requestId,
      });

    if (entitlement.entitlement === 'revoked') {
      return sendJson(res, 200, {
        status: 'refunded',
        entitlement: 'revoked',
        email: entitlement.email,
        orderId: entitlement.polarOrderId,
      });
    }

    if (entitlement.entitlement === 'active') {
      const downloadToken = createDownloadToken(
        entitlement.polarOrderId || `ord_${user.uid}`,
        entitlement.email,
        user.uid
      );

      return sendJson(res, 200, {
        status: 'paid',
        entitlement: 'active',
        reconciled,
        email: entitlement.email,
        orderId: entitlement.polarOrderId,
        installerFilename: cfg.installerFilename,
        downloadUrl: `/api/download?token=${encodeURIComponent(downloadToken)}`,
      });
    }

    if (polarError) {
      return sendJson(res, 502, {
        status: 'error',
        code: errorCode || 'POLAR_API_ERROR',
        environment: cfg.server,
        vercelEnv: (process.env.VERCEL_ENV || 'local').trim() || 'local',
        requestId,
        entitlement: 'none',
        error: 'Temporary Polar verification error. Please retry in a moment.',
        detail: polarError,
      });
    }

    return sendJson(res, 200, {
      status: 'pending',
      entitlement: 'none',
      email: entitlement.email,
      message: 'Waiting for Polar payment confirmation...',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    return sendJson(res, 500, { error: `Order status error: ${msg}` });
  }
}
