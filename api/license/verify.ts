import type { IncomingMessage, ServerResponse } from 'node:http';
import { getPolarClient, readJsonBody, readStore, sendJson } from '../_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body: { licenseKey?: string } = {};
  try {
    body = await readJsonBody<{ licenseKey?: string }>(req);
  } catch {
    return sendJson(res, 400, { valid: false, error: 'Invalid JSON request body.' });
  }

  const key = String(body.licenseKey || '').trim().toUpperCase();
  if (!key) {
    return sendJson(res, 400, { valid: false, error: 'License key is required.' });
  }

  const store = await readStore();
  const order = store.orders.find((o) => o.licenseKey?.toUpperCase() === key);

  if (order) {
    if (order.status === 'refunded' || order.licenseStatus === 'revoked') {
      return sendJson(res, 403, {
        valid: false,
        status: 'revoked',
        error: 'This license has been revoked due to a refund.',
      });
    }

    return sendJson(res, 200, {
      valid: true,
      status: 'active',
      orderId: order.orderId,
    });
  }

  // Fallback: check Polar License Keys API if configured
  const polar = await getPolarClient();
  if (polar) {
    try {
      const list = await polar.licenseKeys.list({});
      const items =
        (list as unknown as { result?: { items?: Array<{ key?: string; status?: string }> } })?.result?.items ||
        [];
      const match = items.find((item) => item.key?.toUpperCase() === key);
      if (match) {
        if (match.status !== 'granted') {
          return sendJson(res, 403, {
            valid: false,
            status: 'revoked',
            error: 'This license key is no longer active.',
          });
        }
        return sendJson(res, 200, { valid: true, status: 'active' });
      }
    } catch {
      // fall through to 404
    }
  }

  return sendJson(res, 404, { valid: false, error: 'License key not found.' });
}
