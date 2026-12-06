import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createDownloadToken,
  getPolarConfig,
  getRequestOrigin,
  readRawBody,
  readStore,
  resolvePolarLicenseKey,
  sendJson,
  sendLicenseEmail,
  webhooks,
  writeStore,
} from '../_lib/polar.js';

// Disable automatic body parsing so Polar webhook signature verification uses exact raw bytes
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
    console.error(
      `[Polar Webhook] Missing required ${cfg.server} variable(s):`,
      cfg.missingWebhookVars.join(', ')
    );
    return sendJson(res, 500, {
      error: `Missing required Polar ${cfg.server} environment variable(s): ${cfg.missingWebhookVars.join(', ')}.`,
    });
  }

  const rawBody = await readRawBody(req);
  const headers = {
    'webhook-id': String(req.headers['webhook-id'] || ''),
    'webhook-timestamp': String(req.headers['webhook-timestamp'] || ''),
    'webhook-signature': String(req.headers['webhook-signature'] || ''),
  };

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

  const store = await readStore();
  const webhookId = headers['webhook-id'];

  if (webhookId && store.processedWebhookIds.includes(webhookId)) {
    return sendJson(res, 200, { received: true, duplicate: true });
  }

  const eventType = event.type as string;
  const data = (event.data || {}) as unknown as Record<string, unknown>;
  const now = new Date().toISOString();
  const origin = getRequestOrigin(req);

  if (eventType === 'order.paid') {
    const orderId = String(data.id || `ord_${crypto.randomUUID()}`);
    const checkoutId = (data.checkout_id as string) || null;
    const productId = String(data.product_id || '');
    const customerId = (data.customer_id as string) || null;
    const customerObj = data.customer as { email?: string } | undefined;
    const customerEmail = String(
      customerObj?.email || data.customer_email || ''
    ).trim();

    // Enforce product matching when POLAR_PRODUCT_ID is configured
    if (cfg.productId && productId && productId !== cfg.productId) {
      if (webhookId) store.processedWebhookIds.push(webhookId);
      await writeStore(store);
      return sendJson(res, 200, { received: true, ignored: 'product_mismatch' });
    }

    if (!customerEmail) {
      return sendJson(res, 400, { error: 'Missing customer email on paid order.' });
    }

    const existingPaid = store.orders.find(
      (o) => o.orderId === orderId && o.status === 'paid'
    );
    if (existingPaid) {
      if (webhookId) store.processedWebhookIds.push(webhookId);
      await writeStore(store);
      return sendJson(res, 200, { received: true, duplicate: true, orderId });
    }

    let order = store.orders.find(
      (o) => (checkoutId && o.checkoutId === checkoutId) || o.orderId === orderId
    );

    const { licenseKey, licenseSource } = order?.licenseKey
      ? {
          licenseKey: order.licenseKey,
          licenseSource: order.licenseSource,
        }
      : await resolvePolarLicenseKey({ customer_id: customerId });

    const downloadToken = createDownloadToken(orderId, customerEmail);
    const downloadUrl = `${origin}/api/download?token=${encodeURIComponent(downloadToken)}`;

    if (order) {
      order.orderId = orderId;
      order.productId = productId || cfg.productId;
      order.customerId = customerId;
      order.email = customerEmail;
      order.status = 'paid';
      order.licenseKey = licenseKey;
      order.licenseSource = licenseSource;
      order.licenseStatus = 'active';
      order.downloadToken = downloadToken;
      order.paidAt = now;
      order.auditLog.push({ event: 'order.paid', webhookId, at: now });
    } else {
      order = {
        orderId,
        checkoutId,
        productId: productId || cfg.productId,
        customerId,
        email: customerEmail,
        status: 'paid',
        amount: Number(data.amount ?? 999),
        currency: String(data.currency || 'USD').toUpperCase(),
        licenseKey,
        licenseSource,
        licenseStatus: 'active',
        downloadToken,
        createdAt: now,
        paidAt: now,
        auditLog: [{ event: 'order.paid', webhookId, at: now }],
      };
      store.orders.push(order);
    }

    if (webhookId) store.processedWebhookIds.push(webhookId);
    await writeStore(store);

    if (order.licenseKey && !order.emailSentAt) {
      try {
        await sendLicenseEmail({
          email: customerEmail,
          licenseKey: order.licenseKey,
          downloadUrl,
          orderId,
        });
        order.emailSentAt = new Date().toISOString();
        await writeStore(store);
      } catch (emailErr) {
        console.error('[Email] Failed to send license email:', emailErr);
      }
    }

    return sendJson(res, 200, { received: true, orderId });
  }

  if (eventType === 'order.refunded' || eventType === 'refund.created') {
    const targetOrderId =
      eventType === 'order.refunded'
        ? String(data.id || '')
        : String(data.order_id || '');
    const refundId = eventType === 'refund.created' ? String(data.id || '') : null;

    const order = store.orders.find((o) => o.orderId === targetOrderId);
    if (order) {
      order.status = 'refunded';
      order.licenseStatus = 'revoked';
      order.downloadToken = null;
      order.refundedAt = now;
      order.auditLog.push({
        event: eventType,
        refundId,
        webhookId,
        reason: String(data.reason || 'polar_refund_webhook'),
        at: now,
      });
    }

    if (webhookId) store.processedWebhookIds.push(webhookId);
    await writeStore(store);

    return sendJson(res, 200, { received: true, refundedOrderId: targetOrderId });
  }

  if (eventType === 'benefit_grant.created' || eventType === 'benefit_grant.updated') {
    const orderId = (data.order_id as string) || null;
    const customerId = (data.customer_id as string) || null;
    const benefitId = (data.benefit_id as string) || null;
    const properties = data.properties as
      | { license_key_id?: string; display_key?: string }
      | undefined;

    const order = store.orders.find(
      (o) =>
        (orderId && o.orderId === orderId) ||
        (customerId && o.customerId === customerId && o.status === 'paid')
    );

    if (order && order.status === 'paid') {
      const resolved = await resolvePolarLicenseKey({
        customer_id: customerId,
        benefit_id: benefitId,
        properties: properties || null,
      });
      if (resolved.licenseKey) {
        order.licenseKey = resolved.licenseKey;
        order.licenseSource = resolved.licenseSource;
      }
      order.auditLog.push({ event: eventType, webhookId, at: now });

      if (order.licenseKey && order.email && !order.emailSentAt && order.downloadToken && order.orderId) {
        try {
          const dlUrl = `${origin}/api/download?token=${encodeURIComponent(order.downloadToken)}`;
          await sendLicenseEmail({
            email: order.email,
            licenseKey: order.licenseKey,
            downloadUrl: dlUrl,
            orderId: order.orderId,
          });
          order.emailSentAt = new Date().toISOString();
        } catch (emailErr) {
          console.error('[Email] Failed to send license email on benefit_grant:', emailErr);
        }
      }
    }

    if (webhookId) store.processedWebhookIds.push(webhookId);
    await writeStore(store);

    return sendJson(res, 200, { received: true, eventType });
  }

  if (eventType === 'benefit_grant.revoked') {
    const orderId = (data.order_id as string) || null;
    const customerId = (data.customer_id as string) || null;

    const order = store.orders.find(
      (o) =>
        (orderId && o.orderId === orderId) ||
        (customerId && o.customerId === customerId)
    );

    if (order) {
      order.licenseStatus = 'revoked';
      order.downloadToken = null;
      order.auditLog.push({
        event: 'benefit_grant.revoked',
        webhookId,
        at: now,
      });
    }

    if (webhookId) store.processedWebhookIds.push(webhookId);
    await writeStore(store);

    return sendJson(res, 200, { received: true, revokedOrderId: order?.orderId || null });
  }

  if (webhookId) {
    store.processedWebhookIds.push(webhookId);
    await writeStore(store);
  }

  return sendJson(res, 202, { received: true, ignored: eventType });
}
