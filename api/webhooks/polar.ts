import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarConfig,
  getPolarWebhooks,
  getRequestOrigin,
  readRawBody,
  sendAccountConfirmationEmail,
  sendJson,
} from '../_lib/polar.js';
import { getAdminDb, getFirebaseInitError } from '../_lib/firebaseAdmin.js';
import {
  grantLifetimeEntitlement,
  isWebhookProcessed,
  markOrderEmailSent,
  markWebhookProcessed,
  revokeEntitlementByOrder,
} from '../_lib/entitlements.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const cfg = getPolarConfig();
  if (cfg.missingWebhookVars.length > 0) {
    return sendJson(res, 500, {
      error: `Missing required Polar ${cfg.server} environment variable(s): ${cfg.missingWebhookVars.join(', ')}.`,
    });
  }

  const db = await getAdminDb();
  if (!db) {
    const fbError = getFirebaseInitError();
    console.error('[Polar Webhook] Firestore unavailable:', fbError || 'no db');
    return sendJson(res, 503, {
      error: fbError || 'Firestore database is unavailable.',
    });
  }

  const rawBody = await readRawBody(req);
  const headers = {
    'webhook-id': String(req.headers['webhook-id'] || ''),
    'webhook-timestamp': String(req.headers['webhook-timestamp'] || ''),
    'webhook-signature': String(req.headers['webhook-signature'] || ''),
  };

  const webhooks = await getPolarWebhooks();
  let event: Awaited<ReturnType<typeof webhooks.validateEvent>>;
  try {
    event = await webhooks.validateEvent(rawBody, headers, cfg.webhookSecret);
  } catch (err) {
    if (err instanceof webhooks.PolarWebhookUnknownTypeError) {
      return sendJson(res, 202, { received: true, ignored: 'unknown_event_type' });
    }
    console.error(
      '[Polar Webhook] Signature verification failed:',
      err instanceof Error ? err.message : err
    );
    return sendJson(res, 403, { error: 'Invalid webhook signature' });
  }

  const webhookId = headers['webhook-id'];
  const eventType = event.type as string;
  console.info('[Polar Webhook] Verified event:', {
    environment: cfg.server,
    eventType,
    webhookId: webhookId || null,
  });

  if (webhookId && (await isWebhookProcessed(webhookId))) {
    console.info('[Polar Webhook] Duplicate webhook skipped:', {
      eventType,
      webhookId,
    });
    return sendJson(res, 200, { received: true, duplicate: true });
  }

  const data = (event.data || {}) as unknown as Record<string, unknown>;
  const origin = getRequestOrigin(req);

  const isPaidOrderEvent =
    eventType === 'order.paid' ||
    ((eventType === 'order.created' || eventType === 'order.updated') &&
      (data.paid === true || data.status === 'paid') &&
      data.status !== 'refunded');

  const isRevokeEvent =
    eventType === 'order.refunded' ||
    eventType === 'refund.created' ||
    eventType === 'benefit_grant.revoked' ||
    (eventType === 'order.updated' && data.status === 'refunded');

  if (isPaidOrderEvent) {
    const orderId = String(data.id || `ord_${crypto.randomUUID()}`);
    const checkoutId = (data.checkout_id as string) || null;
    const productId = String(data.product_id || '');
    const customerId = (data.customer_id as string) || null;
    const customerObj = data.customer as
      | { email?: string; external_id?: string }
      | undefined;
    const metadata = data.metadata as
      | { firebase_uid?: string; environment?: string }
      | undefined;

    if (metadata?.environment && metadata.environment !== cfg.server) {
      console.info('[Polar Webhook] Ignored environment_mismatch:', {
        eventType,
        orderId,
        expectedEnvironment: cfg.server,
        orderEnvironment: metadata.environment,
      });
      await markWebhookProcessed(webhookId, eventType);
      return sendJson(res, 200, { received: true, ignored: 'environment_mismatch' });
    }

    const customerEmail = String(
      customerObj?.email || data.customer_email || ''
    )
      .trim()
      .toLowerCase();

    const firebaseUid = String(
      metadata?.firebase_uid ||
        customerObj?.external_id ||
        data.external_customer_id ||
        ''
    ).trim();

    if (cfg.productId && productId && productId !== cfg.productId) {
      console.info('[Polar Webhook] Ignored product_mismatch:', {
        eventType,
        orderId,
        productId,
      });
      await markWebhookProcessed(webhookId, eventType);
      return sendJson(res, 200, { received: true, ignored: 'product_mismatch' });
    }

    if (!firebaseUid) {
      console.error('[Polar Webhook] Paid order missing trusted firebase_uid:', {
        eventType,
        orderId,
      });
      return sendJson(res, 400, {
        error: 'Order is missing server-generated firebase_uid metadata.',
      });
    }

    const { alreadyPaid, order } = await grantLifetimeEntitlement({
      uid: firebaseUid,
      email: customerEmail,
      orderId,
      checkoutId,
      customerId,
      productId: productId || cfg.productId,
      amount: Number(data.amount ?? 999),
      currency: String(data.currency || 'USD').toUpperCase(),
      webhookId,
    });

    console.info('[Polar Webhook] Firestore entitlement write result:', {
      eventType,
      orderId,
      uid: firebaseUid,
      alreadyPaid,
      status: 'active',
    });

    await markWebhookProcessed(webhookId, eventType);

    if (!alreadyPaid && !order.emailSentAt && customerEmail) {
      try {
        const downloadToken = createDownloadToken(
          orderId,
          customerEmail,
          firebaseUid
        );
        const downloadUrl = `${origin}/api/download?token=${encodeURIComponent(downloadToken)}`;
        await sendAccountConfirmationEmail({
          email: customerEmail,
          downloadUrl,
          orderId,
        });
        await markOrderEmailSent(orderId);
      } catch (emailErr) {
        console.error('[Email] Failed to send confirmation email:', emailErr);
      }
    }

    return sendJson(res, 200, {
      received: true,
      orderId,
      uid: firebaseUid,
      duplicate: alreadyPaid,
    });
  }

  if (isRevokeEvent) {
    const targetOrderId =
      eventType === 'order.refunded' || eventType === 'order.updated'
        ? String(data.id || '')
        : String(data.order_id || '');

    const revokedUid = targetOrderId
      ? await revokeEntitlementByOrder({
          orderId: targetOrderId,
          eventType,
          webhookId,
          reason: String(data.reason || eventType),
        })
      : null;

    console.info('[Polar Webhook] Entitlement revocation processed:', {
      eventType,
      orderId: targetOrderId || null,
      uid: revokedUid,
    });

    await markWebhookProcessed(webhookId, eventType);

    return sendJson(res, 200, {
      received: true,
      revokedOrderId: targetOrderId || null,
      uid: revokedUid,
    });
  }

  await markWebhookProcessed(webhookId, eventType);
  return sendJson(res, 202, { received: true, ignored: eventType });
}
