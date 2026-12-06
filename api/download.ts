import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarConfig,
  readStore,
  sendJson,
  verifyDownloadToken,
} from './_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const url = new URL(req.url || '/', 'https://localhost');
  const token = String(url.searchParams.get('token') || '').trim();
  const payload = verifyDownloadToken(token);

  if (!payload) {
    return sendJson(res, 403, {
      error: 'Unauthorized: A verified Kairo purchase is required to download the Windows installer.',
    });
  }

  const store = await readStore();
  const order = store.orders.find(
    (o) =>
      o.orderId === payload.oid &&
      o.email === payload.email &&
      o.status === 'paid' &&
      o.licenseStatus === 'active'
  );

  // If store is empty (e.g. cold serverless instance without KV), still enforce
  // valid HMAC signature on payload, while blocking any known refunded/revoked order.
  const revokedMatch = store.orders.find(
    (o) =>
      o.orderId === payload.oid &&
      (o.status === 'refunded' || o.licenseStatus === 'revoked')
  );
  if (revokedMatch) {
    return sendJson(res, 403, {
      error: 'Unauthorized: This order has been refunded or revoked.',
    });
  }

  if (store.orders.length > 0 && !order) {
    return sendJson(res, 403, {
      error: 'Unauthorized: Active verified order not found.',
    });
  }

  const cfg = getPolarConfig();
  if (cfg.installerStorageUrl) {
    res.statusCode = 302;
    res.setHeader('Location', cfg.installerStorageUrl);
    res.end();
    return;
  }

  const localInstaller = path.join(process.cwd(), 'server', 'releases', cfg.installerFilename);
  if (!fs.existsSync(localInstaller)) {
    return sendJson(res, 404, {
      error: 'Windows installer storage URL is not configured on the server.',
    });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${cfg.installerFilename}"`);
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(localInstaller).pipe(res);
}
