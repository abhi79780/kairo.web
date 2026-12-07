import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '../../_lib/polar.js';
import {
  sendUnauthorized,
  verifyFirebaseRequest,
} from '../../_lib/firebaseAdmin.js';
import { deactivateUserDevice } from '../../_lib/entitlements.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  let body: { idToken?: string; deviceId?: string } = {};
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
  }

  const user = await verifyFirebaseRequest(req, body.idToken);
  if (!user) {
    return sendUnauthorized(res, 'Authentication required.');
  }

  const deviceId = String(body.deviceId || '').trim();
  if (!deviceId) {
    return sendJson(res, 400, { ok: false, error: 'deviceId is required.' });
  }

  const devices = await deactivateUserDevice(user.uid, deviceId);

  return sendJson(res, 200, {
    ok: true,
    devices,
  });
}
