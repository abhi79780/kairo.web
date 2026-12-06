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
      error:
        'Unauthorized: A verified Kairo purchase is required to download the Windows installer.',
    });
  }

  const store = await readStore();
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

  const hasSharedKv = Boolean(
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) ||
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  );
  if (hasSharedKv) {
    const activeOrder = store.orders.find(
      (o) =>
        o.orderId === payload.oid &&
        o.email === payload.email &&
        o.status === 'paid' &&
        o.licenseStatus === 'active'
    );
    if (!activeOrder) {
      return sendJson(res, 403, {
        error: 'Unauthorized: Active verified order not found.',
      });
    }
  }

  const cfg = getPolarConfig();
  const filename = cfg.installerFilename || 'Kairo-Windows-Installer.zip';

  // Persistent external object storage / CDN (required on Vercel for ~3.5 GB ZIP)
  if (cfg.installerStorageUrl) {
    res.statusCode = 302;
    res.setHeader('Location', cfg.installerStorageUrl);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  // Local server fallback when running Express / local Node server
  const localInstaller = path.join(process.cwd(), 'server', 'releases', filename);
  if (!fs.existsSync(localInstaller)) {
    return sendJson(res, 503, {
      error: `Installer storage URL (INSTALLER_STORAGE_URL) is not configured for ${filename}.`,
    });
  }

  const stat = fs.statSync(localInstaller);
  res.statusCode = 200;
  res.setHeader(
    'Content-Type',
    filename.endsWith('.zip') ? 'application/zip' : 'application/octet-stream'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(localInstaller).pipe(res);
}
