import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarConfig,
  readJsonBody,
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
    if (req.method !== 'POST' && req.method !== 'GET') {
      res.setHeader('Allow', 'POST, GET');
      return sendJson(res, 405, { authenticated: false, error: 'Method not allowed' });
    }

    let bodyToken = '';
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody<{ idToken?: string }>(req);
        bodyToken = String(body.idToken || '');
      } catch {
        return sendJson(res, 400, { authenticated: false, error: 'Invalid JSON body.' });
      }
    }

    const user = await verifyFirebaseRequest(req, bodyToken);
    const fbError = getFirebaseInitError();
    if (fbError) {
      return sendJson(res, 500, { authenticated: false, error: fbError });
    }
    if (!user) {
      return sendUnauthorized(res, 'Invalid or missing Firebase ID token.');
    }
    if (!(await getAdminDb())) {
      return sendJson(res, 503, {
        authenticated: false,
        error: 'Firestore database is not configured.',
      });
    }

    const requestId = crypto.randomUUID().slice(0, 8);
    const cfg = getPolarConfig();
    const { entitlement: record, polarError, errorCode } =
      await reconcilePolarOrderForUser({
        uid: user.uid,
        email: user.email,
        requestId,
      });

    if (record.entitlement === 'none' && polarError) {
      return sendJson(res, 502, {
        authenticated: true,
        code: errorCode || 'POLAR_API_ERROR',
        environment: cfg.server,
        vercelEnv: (process.env.VERCEL_ENV || 'local').trim() || 'local',
        requestId,
        error:
          'Unable to verify purchase status with Polar right now. Please retry.',
        detail: polarError,
      });
    }

    const hasLifetimeAccess = record.entitlement === 'active';

    const downloadUrl = hasLifetimeAccess
      ? `/api/download?token=${encodeURIComponent(
          createDownloadToken(
            record.polarOrderId || `ord_${user.uid}`,
            user.email,
            user.uid
          )
        )}`
      : null;

    return sendJson(res, 200, {
      authenticated: true,
      uid: user.uid,
      email: record.email || user.email,
      entitlement: record.entitlement,
      hasLifetimeAccess,
      plan: record.plan,
      purchasedAt: record.purchasedAt,
      revokedAt: record.revokedAt,
      devices: record.devices || [],
      installerFilename: cfg.installerFilename,
      downloadUrl,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[Entitlement] Unhandled error:', msg);
    return sendJson(res, 500, { authenticated: false, error: `Server error: ${msg}` });
  }
}
