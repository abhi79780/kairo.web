import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarConfig,
  sendJson,
  verifyDownloadToken,
} from './_lib/polar.js';
import { getAdminDb } from './_lib/firebaseAdmin.js';
import type { PolarOrderAuditRecord } from './_lib/entitlements.js';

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

  // When Firestore is configured, verify order has not been refunded or revoked
  const db = await getAdminDb();
  if (db) {
    const orderSnap = await db.collection('polar_orders').doc(payload.oid).get();
    if (orderSnap.exists) {
      const order = orderSnap.data() as PolarOrderAuditRecord;
      if (order.status === 'refunded') {
        return sendJson(res, 403, {
          error: 'Unauthorized: This order has been refunded or revoked.',
        });
      }
    }
  }

  const cfg = getPolarConfig();
  const filename = cfg.installerFilename || 'KairoSetup-1.00.exe';

  if (cfg.installerStorageUrl) {
    res.statusCode = 302;
    res.setHeader('Location', cfg.installerStorageUrl);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  const localInstaller = path.join(process.cwd(), 'server', 'releases', filename);
  if (!fs.existsSync(localInstaller)) {
    return sendJson(res, 503, {
      error: `Installer storage URL (INSTALLER_STORAGE_URL) is not configured for ${filename}.`,
    });
  }

  const stat = fs.statSync(localInstaller);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(localInstaller).pipe(res);
}
