import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { createPolar, webhooks } from '@polar-sh/sdk/2026-10';
import nodemailer from 'nodemailer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const RELEASES_DIR = path.join(__dirname, 'releases');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const EMAILS_FILE = path.join(DATA_DIR, 'emails.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(RELEASES_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 4000);
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const INSTALLER_FILENAME = process.env.INSTALLER_FILENAME || 'Kairo-Windows-Installer.zip';
const INSTALLER_PATH = path.join(RELEASES_DIR, INSTALLER_FILENAME);
const INSTALLER_STORAGE_URL = process.env.INSTALLER_STORAGE_URL || '';

const DOWNLOAD_SECRET =
  process.env.DOWNLOAD_SECRET ||
  crypto.createHash('sha256').update(`kairo-dev-download-${ROOT_DIR}`).digest('hex');

// Explicit Polar Environment Selection (Sandbox and Production credentials never mix)
const EXPLICIT_MODE = (process.env.POLAR_MODE || process.env.POLAR_SERVER || '')
  .trim()
  .toLowerCase();
const SANDBOX_SERVER_VAL = (process.env.POLAR_SANDBOX_SERVER || '')
  .trim()
  .toLowerCase();
const SANDBOX_ACTIVE =
  EXPLICIT_MODE === 'sandbox' ||
  SANDBOX_SERVER_VAL === 'sandbox' ||
  SANDBOX_SERVER_VAL === 'true' ||
  SANDBOX_SERVER_VAL === '1' ||
  SANDBOX_SERVER_VAL.includes('sandbox-api.polar.sh');

const POLAR_SERVER = SANDBOX_ACTIVE ? 'sandbox' : 'production';
const TOKEN_VAR_NAME = SANDBOX_ACTIVE ? 'POLAR_SANDBOX_ACCESS_TOKEN' : 'POLAR_ACCESS_TOKEN';
const PRODUCT_VAR_NAME = SANDBOX_ACTIVE ? 'POLAR_SANDBOX_PRODUCT_ID' : 'POLAR_PRODUCT_ID';
const POLAR_ACCESS_TOKEN = (process.env[TOKEN_VAR_NAME] || '').trim();
const POLAR_PRODUCT_ID = (process.env[PRODUCT_VAR_NAME] || '').trim();
const POLAR_SUCCESS_URL =
  process.env.POLAR_SUCCESS_URL || `${APP_URL}/purchase-success?checkout_id={CHECKOUT_ID}`;

// Standard Webhooks base64 secret for local test verification when webhook secret is unset
const LOCAL_TEST_WEBHOOK_SECRET = `whsec_${Buffer.from('kairo-polar-local-test-webhook-secret').toString('base64')}`;
const POLAR_WEBHOOK_SECRET =
  (SANDBOX_ACTIVE
    ? process.env.POLAR_SANDBOX_WEBHOOK_SECRET
    : process.env.POLAR_WEBHOOK_SECRET
  )?.trim() || LOCAL_TEST_WEBHOOK_SECRET;
const IS_LIVE_POLAR = Boolean(POLAR_ACCESS_TOKEN && POLAR_PRODUCT_ID);

const polar = IS_LIVE_POLAR
  ? createPolar({
      accessToken: POLAR_ACCESS_TOKEN,
      environment: POLAR_SERVER,
    })
  : null;

function readJsonStore(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonStore(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function generateLicenseKey() {
  const bytes = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `KAIRO-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}-${bytes.slice(12, 16)}`;
}

function createDownloadToken(orderId, email) {
  const payload = {
    oid: orderId,
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', DOWNLOAD_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyDownloadToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', DOWNLOAD_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function signStandardWebhook(secret, msgId, timestampSec, payloadStr) {
  const rawSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const keyBytes = Buffer.from(rawSecret, 'base64');
  const toSign = `${msgId}.${timestampSec}.${payloadStr}`;
  const sig = crypto.createHmac('sha256', keyBytes).update(toSign).digest('base64');
  return `v1,${sig}`;
}

function createMailTransport() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendLicenseEmail({ email, licenseKey, downloadUrl, orderId }) {
  const transporter = createMailTransport();
  const from = process.env.EMAIL_FROM || 'Kairo AI <team.kairo.app@gmail.com>';
  const subject = 'Your Kairo Lifetime License & Windows Download';

  const text = [
    'Thank you for purchasing Kairo for Windows!',
    '',
    `Order ID: ${orderId}`,
    `Customer Email: ${email}`,
    'Product: Kairo Lifetime License ($9.99 USD one-time)',
    '',
    `License Key: ${licenseKey}`,
    '',
    `Download Kairo for Windows (${INSTALLER_FILENAME}):`,
    downloadUrl,
    '',
    'Activation Instructions:',
    `1. Run ${INSTALLER_FILENAME} on Windows 10 or Windows 11 (64-bit).`,
    '2. Open Kairo from your Desktop or Start Menu.',
    '3. Enter your License Key when prompted to activate Lifetime Access.',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0B1221;">
      <h2 style="margin:0 0 8px;color:#0B1221;">Thank you for purchasing Kairo!</h2>
      <p style="margin:0 0 16px;color:#475569;">Your <strong>Kairo Lifetime License ($9.99 USD)</strong> is ready.</p>
      <div style="background:#F8FAFF;border:1px solid #CBD5E1;border-radius:12px;padding:16px;margin-bottom:16px;">
        <div style="font-size:12px;color:#64748B;text-transform:uppercase;font-weight:700;">Your License Key</div>
        <div style="font-family:monospace;font-size:18px;font-weight:700;color:#1E6BFF;margin-top:4px;">${licenseKey}</div>
      </div>
      <p style="margin:0 0 16px;">
        <a href="${downloadUrl}" style="display:inline-block;background:#1E6BFF;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px;">
          Download for Windows (${INSTALLER_FILENAME})
        </a>
      </p>
      <h3 style="font-size:14px;margin:16px 0 6px;">Activation Instructions</h3>
      <ol style="margin:0;padding-left:18px;color:#475569;font-size:13px;line-height:1.6;">
        <li>Run <strong>${INSTALLER_FILENAME}</strong> on Windows 10 or Windows 11 (64-bit).</li>
        <li>Launch Kairo from your Desktop or Start Menu.</li>
        <li>Enter your License Key above to activate Lifetime Access.</li>
      </ol>
    </div>
  `;

  const info = await transporter.sendMail({ from, to: email, subject, text, html });

  const emails = readJsonStore(EMAILS_FILE, []);
  emails.push({
    id: crypto.randomUUID(),
    to: email,
    subject,
    orderId,
    licenseKey,
    downloadUrl,
    sentAt: new Date().toISOString(),
    transport: process.env.SMTP_HOST ? 'smtp' : 'local_json_spool',
    messageId: info.messageId,
  });
  writeJsonStore(EMAILS_FILE, emails);

  return info;
}

/**
 * Retrieve Polar License Key if Polar's License Key benefit is configured,
 * otherwise issue a Kairo entitlement key.
 */
async function resolveLicenseEntitlement(orderData) {
  if (polar && process.env.POLAR_LICENSE_BENEFIT_ID && orderData?.customer_id) {
    try {
      const grants = await polar.licenseKeys.list({
        benefit_id: process.env.POLAR_LICENSE_BENEFIT_ID,
      });
      const items = grants?.result?.items || grants?.items || [];
      const match = items.find(
        (item) =>
          item.customer_id === orderData.customer_id &&
          item.status === 'granted'
      );
      if (match?.key) {
        return { licenseKey: match.key, licenseSource: 'polar_benefit' };
      }
    } catch (err) {
      console.warn('[Polar] Could not fetch Polar license key benefit, issuing local entitlement:', err?.message || err);
    }
  }
  return { licenseKey: generateLicenseKey(), licenseSource: 'kairo_entitlement' };
}

const app = express();
app.use(cors({ origin: true, credentials: true }));

/**
 * 1. Polar.sh Webhook Endpoint (MUST use raw body BEFORE express.json)
 *    Handles: order.paid, order.refunded, refund.created
 */
app.post(
  '/api/webhooks/polar',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const headers = {
      'webhook-id': String(req.headers['webhook-id'] || ''),
      'webhook-timestamp': String(req.headers['webhook-timestamp'] || ''),
      'webhook-signature': String(req.headers['webhook-signature'] || ''),
    };

    let event;
    try {
      event = await webhooks.validateEvent(req.body, headers, POLAR_WEBHOOK_SECRET);
    } catch (err) {
      if (err instanceof webhooks.PolarWebhookUnknownTypeError) {
        return res.status(202).json({ received: true, ignored: 'unknown_event_type' });
      }
      console.error('[Polar Webhook] Signature verification failed:', err?.message || err);
      return res.status(403).json({ error: 'Invalid webhook signature' });
    }

    const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });
    const webhookId = headers['webhook-id'];

    if (webhookId && store.processedWebhookIds.includes(webhookId)) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    const eventType = event.type;
    const data = event.data || {};

    if (eventType === 'order.paid') {
      const orderId = data.id || `ord_${crypto.randomUUID()}`;
      const checkoutId = data.checkout_id || data.metadata?.checkout_id || null;
      const productId = data.product_id || POLAR_PRODUCT_ID || 'kairo_lifetime_license';
      const customerId = data.customer_id || null;
      const customerEmail =
        data.customer?.email || data.customer_email || data.metadata?.email || '';

      if (POLAR_PRODUCT_ID && data.product_id && data.product_id !== POLAR_PRODUCT_ID) {
        if (webhookId) store.processedWebhookIds.push(webhookId);
        writeJsonStore(ORDERS_FILE, store);
        return res.status(200).json({ received: true, ignored: 'product_mismatch' });
      }

      if (!customerEmail) {
        return res.status(400).json({ error: 'Missing customer email on paid order.' });
      }

      // Idempotency: prevent duplicate license delivery for an already-paid order
      const existingPaid = store.orders.find(
        (o) => o.orderId === orderId && o.status === 'paid'
      );
      if (existingPaid) {
        if (webhookId) store.processedWebhookIds.push(webhookId);
        writeJsonStore(ORDERS_FILE, store);
        return res.status(200).json({ received: true, duplicate: true, orderId });
      }

      let order = store.orders.find(
        (o) => (checkoutId && o.checkoutId === checkoutId) || o.orderId === orderId
      );

      const { licenseKey, licenseSource } = order?.licenseKey
        ? { licenseKey: order.licenseKey, licenseSource: order.licenseSource || 'kairo_entitlement' }
        : await resolveLicenseEntitlement(data);

      const downloadToken = createDownloadToken(orderId, customerEmail);
      const downloadUrl = `${APP_URL}/api/download?token=${encodeURIComponent(downloadToken)}`;
      const now = new Date().toISOString();

      if (order) {
        order.orderId = orderId;
        order.productId = productId;
        order.customerId = customerId;
        order.email = customerEmail;
        order.status = 'paid';
        order.licenseKey = licenseKey;
        order.licenseSource = licenseSource;
        order.licenseStatus = 'active';
        order.downloadToken = downloadToken;
        order.paidAt = now;
        order.auditLog = order.auditLog || [];
        order.auditLog.push({ event: 'order.paid', webhookId, at: now });
      } else {
        order = {
          orderId,
          checkoutId,
          productId,
          customerId,
          email: customerEmail,
          status: 'paid',
          amount: data.amount ?? 999,
          currency: (data.currency || 'USD').toUpperCase(),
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
      writeJsonStore(ORDERS_FILE, store);

      if (!order.emailSentAt) {
        try {
          await sendLicenseEmail({
            email: customerEmail,
            licenseKey,
            downloadUrl,
            orderId,
          });
          order.emailSentAt = new Date().toISOString();
          writeJsonStore(ORDERS_FILE, store);
        } catch (emailErr) {
          console.error('[Email] Failed to send license email:', emailErr);
        }
      }

      return res.status(200).json({ received: true, orderId });
    }

    if (eventType === 'order.refunded' || eventType === 'refund.created') {
      const targetOrderId =
        eventType === 'order.refunded' ? data.id : data.order_id;
      const refundId = eventType === 'refund.created' ? data.id : null;
      const now = new Date().toISOString();

      const order = store.orders.find((o) => o.orderId === targetOrderId);
      if (order) {
        order.status = 'refunded';
        order.licenseStatus = 'revoked';
        order.downloadToken = null; // Invalidate protected download access
        order.refundedAt = now;
        order.auditLog = order.auditLog || [];
        order.auditLog.push({
          event: eventType,
          refundId,
          webhookId,
          reason: data.reason || 'polar_refund_webhook',
          at: now,
        });
      }

      if (webhookId) store.processedWebhookIds.push(webhookId);
      writeJsonStore(ORDERS_FILE, store);

      return res.status(200).json({ received: true, refundedOrderId: targetOrderId });
    }

    if (eventType === 'benefit_grant.created' || eventType === 'benefit_grant.updated') {
      const orderId = data.order_id || null;
      const customerId = data.customer_id || null;
      const now = new Date().toISOString();
      const order = store.orders.find(
        (o) =>
          (orderId && o.orderId === orderId) ||
          (customerId && o.customerId === customerId && o.status === 'paid')
      );

      if (order && order.status === 'paid') {
        if (data.properties?.display_key) {
          order.licenseKey = data.properties.display_key;
          order.licenseSource = 'polar_benefit';
        }
        order.auditLog = order.auditLog || [];
        order.auditLog.push({ event: eventType, webhookId, at: now });
      }

      if (webhookId) store.processedWebhookIds.push(webhookId);
      writeJsonStore(ORDERS_FILE, store);
      return res.status(200).json({ received: true, eventType });
    }

    if (eventType === 'benefit_grant.revoked') {
      const orderId = data.order_id || null;
      const customerId = data.customer_id || null;
      const now = new Date().toISOString();
      const order = store.orders.find(
        (o) =>
          (orderId && o.orderId === orderId) ||
          (customerId && o.customerId === customerId)
      );

      if (order) {
        order.licenseStatus = 'revoked';
        order.downloadToken = null;
        order.auditLog = order.auditLog || [];
        order.auditLog.push({ event: 'benefit_grant.revoked', webhookId, at: now });
      }

      if (webhookId) store.processedWebhookIds.push(webhookId);
      writeJsonStore(ORDERS_FILE, store);
      return res.status(200).json({ received: true, revokedOrderId: order?.orderId || null });
    }

    if (webhookId) {
      store.processedWebhookIds.push(webhookId);
      writeJsonStore(ORDERS_FILE, store);
    }

    return res.status(202).json({ received: true, ignored: eventType });
  }
);

app.use(express.json());

/**
 * 2. Create Polar.sh Checkout Session (Backend-Only) — supports both /api/checkout and /api/polar/checkout
 */
async function handleCheckoutCreate(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  console.info('[Polar Checkout] Config diagnostics:', {
    environment: POLAR_SERVER,
    tokenConfigured: Boolean(POLAR_ACCESS_TOKEN),
    productIdConfigured: Boolean(POLAR_PRODUCT_ID),
  });

  const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });

  if (SANDBOX_ACTIVE && (!POLAR_ACCESS_TOKEN || !POLAR_PRODUCT_ID) && process.env.NODE_ENV === 'production') {
    const missing = [];
    if (!POLAR_ACCESS_TOKEN) missing.push(TOKEN_VAR_NAME);
    if (!POLAR_PRODUCT_ID) missing.push(PRODUCT_VAR_NAME);
    return res.status(500).json({
      error: `Missing required Polar sandbox environment variable(s): ${missing.join(', ')}.`,
    });
  }

  if (IS_LIVE_POLAR && polar) {
    try {
      await polar.products.get(POLAR_PRODUCT_ID);
    } catch (prodErr) {
      const statusCode = prodErr?.statusCode || prodErr?.status || 502;
      return res.status(502).json({
        error: `Polar ${POLAR_SERVER} product verification failed (HTTP ${statusCode}): confirm ${PRODUCT_VAR_NAME} belongs to the ${POLAR_SERVER} organization for ${TOKEN_VAR_NAME}.`,
      });
    }

    try {
      const checkout = await polar.checkouts.create({
        products: [POLAR_PRODUCT_ID],
        success_url: POLAR_SUCCESS_URL,
        return_url: APP_URL,
        ...(email ? { customer_email: email } : {}),
        ...(name ? { customer_name: name } : {}),
        metadata: {
          product: 'kairo_lifetime_license',
          environment: POLAR_SERVER,
        },
      });

      console.info('[Polar Checkout] Session created:', {
        environment: POLAR_SERVER,
        checkoutId: checkout.id,
        status: checkout.status,
      });

      store.orders.push({
        orderId: null,
        checkoutId: checkout.id,
        productId: POLAR_PRODUCT_ID,
        email: email || null,
        status: 'pending',
        amount: 999,
        currency: 'USD',
        licenseKey: null,
        licenseStatus: 'pending',
        downloadToken: null,
        createdAt: new Date().toISOString(),
        auditLog: [{ event: `checkout.created.${POLAR_SERVER}`, at: new Date().toISOString() }],
      });
      writeJsonStore(ORDERS_FILE, store);

      return res.json({
        mode: 'polar',
        environment: POLAR_SERVER,
        checkoutId: checkout.id,
        checkoutUrl: checkout.url,
      });
    } catch (err) {
      const statusCode = err?.statusCode || err?.status || 502;
      const rawDetail = err?.body || err?.message || 'Unknown Polar API error';
      const safeDetail = typeof rawDetail === 'string' ? rawDetail.slice(0, 300) : JSON.stringify(rawDetail).slice(0, 300);
      console.error('[Polar Checkout] API failure:', {
        environment: POLAR_SERVER,
        statusCode,
        detail: safeDetail,
      });
      return res.status(502).json({
        error: `Polar ${POLAR_SERVER} checkout failed (HTTP ${statusCode}): ${safeDetail}`,
      });
    }
  }

  // Local test mode (still requires signed webhook verification before license/download)
  if (!email) {
    return res.status(400).json({ error: 'Email address is required for checkout.' });
  }

  const checkoutId = `chk_test_${crypto.randomBytes(8).toString('hex')}`;
  store.orders.push({
    orderId: null,
    checkoutId,
    productId: POLAR_PRODUCT_ID || 'pdt_kairo_lifetime_test',
    email,
    status: 'pending',
    amount: 999,
    currency: 'USD',
    licenseKey: null,
    licenseStatus: 'pending',
    downloadToken: null,
    createdAt: new Date().toISOString(),
    auditLog: [{ event: 'checkout.created_local_test', at: new Date().toISOString() }],
  });
  writeJsonStore(ORDERS_FILE, store);

  return res.json({
    mode: 'local_test',
    checkoutId,
    checkoutUrl: null,
  });
}

app.post('/api/checkout', handleCheckoutCreate);
app.post('/api/polar/checkout', handleCheckoutCreate);

/**
 * 3. Local Test Only: Dispatch a signed Polar Standard Webhooks event (`order.paid` or `order.refunded`)
 *    to `/api/webhooks/polar` when live Polar credentials are not configured.
 */
app.post('/api/test/simulate-polar-webhook', async (req, res) => {
  if (IS_LIVE_POLAR) {
    return res.status(403).json({ error: 'Disabled when live Polar credentials are configured.' });
  }

  const checkoutId = String(req.body?.checkoutId || '').trim();
  const eventType = req.body?.eventType === 'order.refunded' ? 'order.refunded' : 'order.paid';

  const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });
  const order = store.orders.find((o) => o.checkoutId === checkoutId || o.orderId === checkoutId);

  if (!order) {
    return res.status(404).json({ error: 'Checkout session not found.' });
  }

  const orderId = order.orderId || `ord_test_${crypto.randomBytes(6).toString('hex')}`;
  const payloadObj =
    eventType === 'order.paid'
      ? {
          type: 'order.paid',
          timestamp: new Date().toISOString(),
          data: {
            id: orderId,
            checkout_id: order.checkoutId,
            product_id: order.productId,
            amount: 999,
            currency: 'USD',
            customer: { email: order.email },
            metadata: { checkout_id: order.checkoutId, email: order.email },
          },
        }
      : {
          type: 'order.refunded',
          timestamp: new Date().toISOString(),
          data: {
            id: orderId,
            reason: 'test_refund_simulation',
          },
        };

  const payload = JSON.stringify(payloadObj);
  const msgId = `msg_${crypto.randomUUID()}`;
  const timestampSec = String(Math.floor(Date.now() / 1000));
  const signature = signStandardWebhook(POLAR_WEBHOOK_SECRET, msgId, timestampSec, payload);

  const whRes = await fetch(`http://127.0.0.1:${PORT}/api/webhooks/polar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'webhook-id': msgId,
      'webhook-timestamp': timestampSec,
      'webhook-signature': signature,
    },
    body: payload,
  });

  if (!whRes.ok) {
    const errText = await whRes.text();
    return res.status(500).json({ error: `Webhook dispatch failed: ${errText}` });
  }

  return res.json({ ok: true, eventType, orderId, checkoutId: order.checkoutId });
});

/**
 * 4. Secure Order Status Polling for /purchase-success
 *    Never issues a license from URL parameters; reads only webhook-verified records.
 */
app.get('/api/polar/order-status', (req, res) => {
  const checkoutId = String(req.query.checkout_id || '').trim();
  if (!checkoutId) {
    return res.status(400).json({ error: 'checkout_id is required.' });
  }

  const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });
  const order = store.orders.find((o) => o.checkoutId === checkoutId);

  if (!order) {
    return res.status(404).json({ error: 'Order session not found.' });
  }

  if (order.status === 'refunded' || order.licenseStatus === 'revoked') {
    return res.json({
      status: 'refunded',
      licenseStatus: 'revoked',
      email: order.email,
      orderId: order.orderId,
    });
  }

  if (order.status !== 'paid' || !order.downloadToken) {
    return res.json({
      status: 'pending',
      email: order.email,
      message: 'Waiting for Polar.sh webhook confirmation...',
    });
  }

  return res.json({
    status: 'paid',
    licenseStatus: order.licenseStatus,
    email: order.email,
    orderId: order.orderId,
    installerFilename: INSTALLER_FILENAME,
    downloadUrl: `/api/download?token=${encodeURIComponent(order.downloadToken)}`,
  });
});

/**
 * 5. License Activation Verification Endpoint (blocks refunded/revoked keys)
 */
app.post('/api/license/verify', (req, res) => {
  const key = String(req.body?.licenseKey || '').trim().toUpperCase();
  if (!key) {
    return res.status(400).json({ valid: false, error: 'License key is required.' });
  }

  const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });
  const order = store.orders.find((o) => o.licenseKey === key);

  if (!order) {
    return res.status(404).json({ valid: false, error: 'License key not found.' });
  }

  if (order.status === 'refunded' || order.licenseStatus === 'revoked') {
    return res.status(403).json({
      valid: false,
      status: 'revoked',
      error: 'This license has been revoked due to a refund.',
    });
  }

  return res.json({
    valid: true,
    status: 'active',
    orderId: order.orderId,
  });
});

/**
 * 6. Protected Windows Installer Download
 */
app.get('/api/download', (req, res) => {
  const token = String(req.query.token || '').trim();
  const payload = verifyDownloadToken(token);

  if (!payload) {
    return res.status(403).json({
      error: 'Unauthorized: A verified Kairo purchase is required to download the Windows installer.',
    });
  }

  const store = readJsonStore(ORDERS_FILE, { processedWebhookIds: [], orders: [] });
  const order = store.orders.find(
    (o) =>
      o.orderId === payload.oid &&
      o.email === payload.email &&
      o.status === 'paid' &&
      o.licenseStatus === 'active'
  );

  if (!order) {
    return res.status(403).json({
      error: 'Unauthorized: Active verified order not found.',
    });
  }

  if (INSTALLER_STORAGE_URL) {
    return res.redirect(302, INSTALLER_STORAGE_URL);
  }

  if (!fs.existsSync(INSTALLER_PATH)) {
    return res.status(404).json({ error: 'Windows installer package not found on server.' });
  }

  res.setHeader(
    'Content-Type',
    INSTALLER_FILENAME.endsWith('.zip') ? 'application/zip' : 'application/octet-stream'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${INSTALLER_FILENAME}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(INSTALLER_PATH);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    provider: 'polar.sh',
    polarMode: IS_LIVE_POLAR ? POLAR_SERVER : 'local_test',
    installerReady: Boolean(INSTALLER_STORAGE_URL) || fs.existsSync(INSTALLER_PATH),
  });
});

// Serve built frontend in production & SPA fallback for legal/product routes
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    `[Kairo Server] Listening on http://localhost:${PORT} (provider: polar.sh, mode: ${
      IS_LIVE_POLAR ? POLAR_SERVER : 'local_test'
    })`
  );
});
