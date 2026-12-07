import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createActivationToken,
  getPolarClient,
  getPolarConfig,
  readJsonBody,
  readStore,
  resolvePolarOrganizationId,
  sendJson,
} from '../_lib/polar.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { valid: false, error: 'Method not allowed' });
  }

  let body: { licenseKey?: string; deviceId?: string; deviceLabel?: string } = {};
  try {
    body = await readJsonBody<{
      licenseKey?: string;
      deviceId?: string;
      deviceLabel?: string;
    }>(req);
  } catch {
    return sendJson(res, 400, { valid: false, error: 'Invalid JSON request body.' });
  }

  const key = String(body.licenseKey || '').trim();
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || 'Kairo Windows PC').trim().slice(0, 80);

  if (!key) {
    return sendJson(res, 400, { valid: false, error: 'Please enter a license key.' });
  }
  if (!deviceId) {
    return sendJson(res, 400, { valid: false, error: 'Missing Windows device identifier.' });
  }

  const cfg = getPolarConfig();
  const polar = await getPolarClient();

  if (!polar || cfg.missingCheckoutVars.length > 0) {
    return sendJson(res, 500, {
      valid: false,
      error: `Polar ${cfg.server} licensing is not configured on the server.`,
    });
  }

  // Check local order store for any known refund/revocation
  const store = await readStore();
  const localOrder = store.orders.find(
    (o) => o.licenseKey?.toUpperCase() === key.toUpperCase()
  );
  if (
    localOrder &&
    (localOrder.status === 'refunded' || localOrder.licenseStatus === 'revoked')
  ) {
    return sendJson(res, 403, {
      valid: false,
      status: 'revoked',
      error: 'This license key has been revoked due to a refund.',
    });
  }

  const organizationId = await resolvePolarOrganizationId();
  if (!organizationId) {
    return sendJson(res, 500, {
      valid: false,
      error: `Unable to resolve Polar ${cfg.server} organization for license activation.`,
    });
  }

  let stage: 'validate' | 'activate' = 'validate';
  const apiBaseUrl =
    cfg.server === 'sandbox'
      ? 'https://sandbox-api.polar.sh'
      : 'https://api.polar.sh';

  try {
    // 1. Validate first to check status & expiration before consuming an activation slot
    const validated = (await polar.licenseKeys.validate({
      key,
      organization_id: organizationId,
    })) as unknown as {
      id?: string;
      status?: string;
      expires_at?: string | null;
    };

    if (validated.status && validated.status !== 'granted') {
      return sendJson(res, 403, {
        valid: false,
        environment: cfg.server,
        status: validated.status,
        error: 'This license key has been revoked or disabled.',
      });
    }

    if (validated.expires_at && new Date(validated.expires_at).getTime() < Date.now()) {
      return sendJson(res, 403, {
        valid: false,
        environment: cfg.server,
        status: 'expired',
        error: 'This license key has expired.',
      });
    }

    // 2. Activate on Polar for this Windows device
    stage = 'activate';
    let activationId = '';
    let licenseKeyId = validated.id || '';

    try {
      const activation = (await polar.licenseKeys.activate({
        key,
        organization_id: organizationId,
        label: deviceLabel,
        conditions: { device_id: deviceId },
        meta: { device_id: deviceId, platform: 'windows' },
      })) as unknown as {
        id: string;
        license_key_id: string;
        label: string;
      };
      activationId = activation.id;
      licenseKeyId = activation.license_key_id;
    } catch (actErr: unknown) {
      const aErr = actErr as { statusCode?: number; status?: number; body?: string; message?: string };
      const aDetail = String(aErr?.body || aErr?.message || '').toLowerCase();
      // If Polar benefit does not enable per-device activations, Polar returns 403 "does not support activations".
      // In that case, the already-validated license key is still valid.
      if (aDetail.includes('does not support activations')) {
        console.info('[Polar License Activate] Benefit has no activation limit; using validated key.', {
          environment: cfg.server,
          licenseKeyId,
        });
      } else {
        throw actErr;
      }
    }

    const activationToken = createActivationToken({
      kid: licenseKeyId,
      aid: activationId,
      did: deviceId,
      env: cfg.server,
      iat: Date.now(),
    });

    console.info('[Polar License Activate] Success:', {
      environment: cfg.server,
      licenseKeyId,
      hasActivationId: Boolean(activationId),
    });

    return sendJson(res, 200, {
      valid: true,
      status: 'active',
      environment: cfg.server,
      activationId,
      licenseKeyId,
      activationToken,
      message: 'Kairo activated successfully',
    });
  } catch (err: unknown) {
    const apiErr = err as {
      statusCode?: number;
      status?: number;
      body?: string;
      message?: string;
    };
    const statusCode = apiErr?.statusCode || apiErr?.status || 400;
    const rawDetail = String(apiErr?.body || apiErr?.message || '');
    const lower = rawDetail.toLowerCase();

    console.error('[Polar License Activate] Error:', {
      environment: cfg.server,
      apiBaseUrl,
      stage,
      productId: cfg.productId,
      organizationId,
      statusCode,
      detail: rawDetail.slice(0, 240),
    });

    if (statusCode === 404 || lower.includes('not found')) {
      return sendJson(res, 404, {
        valid: false,
        environment: cfg.server,
        stage,
        error: 'Invalid license key. Please check the key from your purchase email.',
      });
    }
    if (lower.includes('limit') || lower.includes('maximum') || statusCode === 403) {
      return sendJson(res, 403, {
        valid: false,
        environment: cfg.server,
        error:
          'This license key has reached its activation limit or is no longer active.',
      });
    }
    if (lower.includes('expired')) {
      return sendJson(res, 403, {
        valid: false,
        environment: cfg.server,
        error: 'This license key has expired.',
      });
    }

    return sendJson(res, 400, {
      valid: false,
      environment: cfg.server,
      stage,
      error: 'Unable to activate license key. Please verify your key and try again.',
    });
  }
}
