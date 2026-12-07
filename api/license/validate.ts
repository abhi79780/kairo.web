import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getPolarClient,
  getPolarConfig,
  readJsonBody,
  readStore,
  resolvePolarOrganizationId,
  sendJson,
  verifyActivationToken,
} from '../_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { valid: false, error: 'Method not allowed' });
  }

  let body: {
    activationToken?: string;
    licenseKey?: string;
    deviceId?: string;
  } = {};
  try {
    body = await readJsonBody<{
      activationToken?: string;
      licenseKey?: string;
      deviceId?: string;
    }>(req);
  } catch {
    return sendJson(res, 400, { valid: false, error: 'Invalid JSON request body.' });
  }

  const deviceId = String(body.deviceId || '').trim();
  const activationToken = String(body.activationToken || '').trim();
  const licenseKey = String(body.licenseKey || '').trim();

  const cfg = getPolarConfig();
  const polar = await getPolarClient();

  if (!polar) {
    return sendJson(res, 500, {
      valid: false,
      error: `Polar ${cfg.server} licensing is not configured on the server.`,
    });
  }

  // Path 1: Token-based revalidation (no raw license key stored on client)
  if (activationToken) {
    const payload = verifyActivationToken(activationToken);
    if (!payload || (deviceId && payload.did !== deviceId)) {
      return sendJson(res, 403, {
        valid: false,
        status: 'revoked',
        error: 'Activation token is invalid for this device.',
      });
    }

    try {
      const keyObj = (await polar.licenseKeys.get(payload.kid)) as unknown as {
        id?: string;
        status?: string;
        expires_at?: string | null;
      };

      if (keyObj?.status !== 'granted') {
        return sendJson(res, 403, {
          valid: false,
          status: 'revoked',
          error: 'This license has been revoked or disabled.',
        });
      }

      if (keyObj.expires_at && new Date(keyObj.expires_at).getTime() < Date.now()) {
        return sendJson(res, 403, {
          valid: false,
          status: 'expired',
          error: 'This license key has expired.',
        });
      }

      // Confirm activation record still exists when activation limit is used
      if (payload.aid) {
        await polar.licenseKeys.getActivation(payload.kid, payload.aid);
      }

      return sendJson(res, 200, {
        valid: true,
        status: 'active',
        environment: cfg.server,
      });
    } catch (err: unknown) {
      const apiErr = err as { statusCode?: number; status?: number };
      const code = apiErr?.statusCode || apiErr?.status;
      if (code === 404 || code === 403) {
        return sendJson(res, 403, {
          valid: false,
          status: 'revoked',
          error: 'This device activation is no longer active.',
        });
      }
      return sendJson(res, 502, {
        valid: false,
        transient: true,
        error: 'Unable to reach Polar licensing service.',
      });
    }
  }

  // Path 2: Key-based validation
  if (licenseKey) {
    const store = await readStore();
    const localOrder = store.orders.find(
      (o) => o.licenseKey?.toUpperCase() === licenseKey.toUpperCase()
    );
    if (
      localOrder &&
      (localOrder.status === 'refunded' || localOrder.licenseStatus === 'revoked')
    ) {
      return sendJson(res, 403, {
        valid: false,
        status: 'revoked',
        error: 'This license has been revoked due to a refund.',
      });
    }

    const organizationId = await resolvePolarOrganizationId();
    if (!organizationId) {
      return sendJson(res, 500, {
        valid: false,
        error: 'Unable to resolve Polar organization.',
      });
    }

    try {
      const validated = (await polar.licenseKeys.validate({
        key: licenseKey,
        organization_id: organizationId,
      })) as unknown as { status?: string };

      if (validated.status !== 'granted') {
        return sendJson(res, 403, {
          valid: false,
          status: 'revoked',
          error: 'This license key is no longer active.',
        });
      }
      return sendJson(res, 200, { valid: true, status: 'active' });
    } catch {
      return sendJson(res, 404, { valid: false, error: 'License key not found.' });
    }
  }

  return sendJson(res, 400, {
    valid: false,
    error: 'activationToken or licenseKey is required.',
  });
}
