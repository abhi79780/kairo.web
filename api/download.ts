import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarConfig,
  sendJson,
  verifyDownloadToken,
} from './_lib/polar.js';
import {
  getAdminAuth,
  getAdminDb,
  getFirebaseInitError,
  verifyFirebaseRequest,
} from './_lib/firebaseAdmin.js';
import type {
  PolarOrderAuditRecord,
  UserEntitlementRecord,
} from './_lib/entitlements.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Method not allowed' });
    }

    // Fail closed if Firebase Admin Auth or Firestore is unavailable/misconfigured
    const auth = await getAdminAuth();
    const db = await getAdminDb();
    const fbError = getFirebaseInitError();
    if (!auth || !db || fbError) {
      return sendJson(res, 503, {
        error:
          fbError ||
          'Download authorization unavailable: Firebase Admin / Firestore is not configured.',
      });
    }

    const url = new URL(req.url || '/', 'https://localhost');
    const token = String(url.searchParams.get('token') || '').trim();

    let authorizedUid = '';
    let authorizedOrderId = '';

    // Path A: Signed HMAC download token bound to verified order + Firebase UID
    if (token) {
      const payload = verifyDownloadToken(token);
      if (!payload || !payload.uid || !payload.oid) {
        return sendJson(res, 403, {
          error:
            'Unauthorized: Invalid or expired download token. Please sign in to download Kairo.',
        });
      }

      // If a Bearer token is also supplied, it must match the token's Firebase UID
      if (req.headers.authorization) {
        const bearerUser = await verifyFirebaseRequest(req);
        if (!bearerUser || bearerUser.uid !== payload.uid) {
          return sendJson(res, 403, {
            error:
              'Unauthorized: Download token does not match the signed-in Firebase account.',
          });
        }
      }

      const userRecord = await auth.getUser(payload.uid).catch(() => null);
      if (!userRecord || userRecord.disabled) {
        return sendJson(res, 403, {
          error: 'Unauthorized: Firebase account is missing or disabled.',
        });
      }

      authorizedUid = payload.uid;
      authorizedOrderId = payload.oid;
    } else {
      // Path B: Direct Bearer Firebase ID token
      const user = await verifyFirebaseRequest(req);
      if (!user) {
        return sendJson(res, 403, {
          error:
            'Unauthorized: A verified Kairo purchase is required to download the installer.',
        });
      }
      authorizedUid = user.uid;
    }

    if (!authorizedUid) {
      return sendJson(res, 403, {
        error: 'Unauthorized: Missing verified Firebase account.',
      });
    }

    // Verify order ownership & refund status in Firestore
    if (authorizedOrderId && !authorizedOrderId.startsWith('ord_chk_')) {
      const orderSnap = await db
        .collection('polar_orders')
        .doc(authorizedOrderId)
        .get();
      if (orderSnap.exists) {
        const order = orderSnap.data() as PolarOrderAuditRecord;
        if (order.uid && order.uid !== authorizedUid) {
          return sendJson(res, 403, {
            error: 'Unauthorized: Order does not belong to this account.',
          });
        }
        if (order.status === 'refunded') {
          return sendJson(res, 403, {
            error: 'Unauthorized: This order has been refunded or revoked.',
          });
        }
      }
    }

    // Verify active lifetime entitlement directly in Firestore (no fallback)
    const userSnap = await db.collection('users').doc(authorizedUid).get();
    if (!userSnap.exists) {
      return sendJson(res, 403, {
        error:
          'Unauthorized: No active Kairo lifetime entitlement found for this account.',
      });
    }

    const ent = userSnap.data() as UserEntitlementRecord;
    if (ent.entitlement !== 'active') {
      return sendJson(res, 403, {
        error:
          ent.entitlement === 'revoked'
            ? 'Unauthorized: Your Kairo lifetime entitlement has been revoked.'
            : 'Unauthorized: No active Kairo lifetime entitlement found for this account.',
      });
    }

    // Also verify the user's current Polar order has not been refunded
    if (ent.polarOrderId && !ent.polarOrderId.startsWith('ord_chk_')) {
      const currentOrderSnap = await db
        .collection('polar_orders')
        .doc(ent.polarOrderId)
        .get();
      if (currentOrderSnap.exists) {
        const currentOrder = currentOrderSnap.data() as PolarOrderAuditRecord;
        if (currentOrder.status === 'refunded') {
          return sendJson(res, 403, {
            error: 'Unauthorized: This order has been refunded or revoked.',
          });
        }
      }
    }

    const cfg = getPolarConfig();
    const filename = cfg.installerFilename || 'KairoSetup-1.00.exe';

    if (cfg.installerStorageUrl) {
      let targetUrl: URL;
      try {
        targetUrl = new URL(cfg.installerStorageUrl);
      } catch {
        console.error('[Download] Invalid INSTALLER_STORAGE_URL format');
        return sendJson(res, 503, {
          error: `Installer storage URL (INSTALLER_STORAGE_URL) is invalid for ${filename}.`,
        });
      }

      if (
        targetUrl.hostname.endsWith('.blob.vercel-storage.com') &&
        !targetUrl.searchParams.has('download')
      ) {
        targetUrl.searchParams.set('download', '1');
      }

      const probeUrl = new URL(targetUrl.toString());
      let resolvedEtag = '';
      let resolvedSize = 0;
      try {
        const probe = await fetch(probeUrl.toString(), {
          method: 'HEAD',
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        });
        if (!probe.ok) {
          console.error(
            `[Download] Upstream storage returned HTTP ${probe.status} for ${filename}`
          );
          return sendJson(res, 502, {
            error: `Installer storage is unavailable (HTTP ${probe.status}) for ${filename}.`,
          });
        }
        resolvedSize = Number(probe.headers.get('content-length') || '0');
        if (resolvedSize > 0 && resolvedSize < 100 * 1024 * 1024) {
          console.error(
            `[Download] Upstream storage returned outdated/truncated installer (${resolvedSize} bytes) for ${filename}`
          );
          return sendJson(res, 502, {
            error: `Installer storage URL points to an incomplete or outdated file (${resolvedSize} bytes). Update INSTALLER_STORAGE_URL to the full ${filename} Blob URL and redeploy.`,
          });
        }
        resolvedEtag = (probe.headers.get('etag') || '').replace(/[^a-zA-Z0-9_-]/g, '');
      } catch (probeErr) {
        const probeMsg =
          probeErr instanceof Error ? probeErr.message : 'Upstream probe failed';
        console.error('[Download] Upstream storage probe failed:', probeMsg);
        return sendJson(res, 502, {
          error: `Installer storage could not be reached for ${filename}.`,
        });
      }

      if (
        targetUrl.hostname.endsWith('.blob.vercel-storage.com') &&
        !targetUrl.searchParams.has('v')
      ) {
        targetUrl.searchParams.set('v', resolvedEtag || String(Date.now()));
      }

      res.statusCode = 302;
      res.setHeader('Location', targetUrl.toString());
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('X-Installer-Filename', filename);
      if (resolvedSize > 0) {
        res.setHeader('X-Installer-Size', String(resolvedSize));
      }
      res.end();
      return;
    }

    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      return sendJson(res, 503, {
        error: `Installer storage URL (INSTALLER_STORAGE_URL) is not configured for ${filename}.`,
      });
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
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Download server error';
    console.error('[Download] Error:', msg);
    return sendJson(res, 500, { error: `Download failed: ${msg}` });
  }
}
