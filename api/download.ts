import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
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
  const filename = cfg.installerFilename || 'KairoSetup-1.00.exe';

  // Option A: Stream from external persistent object storage URL (if configured)
  if (cfg.installerStorageUrl) {
    try {
      const upstream = await fetch(cfg.installerStorageUrl);
      if (!upstream.ok || !upstream.body) {
        return sendJson(res, 502, {
          error: `Installer storage returned HTTP ${upstream.status}.`,
        });
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      const len = upstream.headers.get('content-length');
      if (len) res.setHeader('Content-Length', len);
      Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res);
      return;
    } catch (err) {
      console.error('[Download] Upstream storage fetch failed:', err);
      return sendJson(res, 502, {
        error: 'Failed to retrieve installer from configured storage.',
      });
    }
  }

  // Option B: Stream from privately bundled deployment asset (server/releases/KairoSetup-1.00.exe)
  const bundledInstaller = path.join(process.cwd(), 'server', 'releases', filename);
  if (!fs.existsSync(bundledInstaller)) {
    return sendJson(res, 404, {
      error:
        'Windows installer package not found. Configure INSTALLER_STORAGE_URL or bundle server/releases/KairoSetup-1.00.exe.',
    });
  }

  const stat = fs.statSync(bundledInstaller);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(bundledInstaller).pipe(res);
}
