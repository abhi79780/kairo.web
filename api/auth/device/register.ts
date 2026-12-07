import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson } from '../../_lib/polar.js';
import {
  sendUnauthorized,
  verifyFirebaseRequest,
} from '../../_lib/firebaseAdmin.js';
import {
  getUserEntitlement,
  registerUserDevice,
} from '../../_lib/entitlements.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  let body: {
    idToken?: string;
    deviceId?: string;
    deviceName?: string;
    platform?: string;
  } = {};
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
  const deviceName = String(body.deviceName || 'Windows PC').trim().slice(0, 80);
  const platform = String(body.platform || 'windows').trim().toLowerCase();

  if (!deviceId) {
    return sendJson(res, 400, { ok: false, error: 'deviceId is required.' });
  }

  const record = await getUserEntitlement(user.uid, user.email);
  if (record.entitlement !== 'active') {
    return sendJson(res, 403, {
      ok: false,
      entitlement: record.entitlement,
      error: 'An active Kairo Lifetime purchase is required to register a device.',
    });
  }

  const devices = await registerUserDevice(user.uid, {
    deviceId,
    deviceName,
    platform,
  });

  return sendJson(res, 200, {
    ok: true,
    entitlement: 'active',
    devices,
  });
}
