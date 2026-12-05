import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import DodoPayments from 'dodopayments';
import { Webhook } from 'standardwebhooks';
import nodemailer from 'nodemailer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const RELEASES_DIR = path.join(__dirname, 'releases');
const PURCHASES_FILE = path.join(DATA_DIR, 'purchases.json');
const EMAILS_FILE = path.join(DATA_DIR, 'emails.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(RELEASES_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 4000);
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const INSTALLER_FILENAME = process.env.INSTALLER_FILENAME || 'KairoSetup-1.00.exe';
const INSTALLER_PATH = path.join(RELEASES_DIR, INSTALLER_FILENAME);
const INSTALLER_STORAGE_URL = process.env.INSTALLER_STORAGE_URL || '';

// Use configured secrets or ephemeral/dev secrets for local test verification
const DOWNLOAD_SECRET =
  process.env.DOWNLOAD_SECRET ||
  crypto.createHash('sha256').update(`kairo-dev-download-${ROOT_DIR}`).digest('hex');

// Standard Webhooks requires a base64-encoded secret prefixed with whsec_
const LOCAL_TEST_WEBHOOK_KEY = `whsec_${Buffer.from('kairo-local-dodo-webhook-test-secret').toString('base64')}`;
const DODO_WEBHOOK_KEY = process.env.DODO_WEBHOOK_KEY || LOCAL_TEST_WEBHOOK_KEY;
const IS_LIVE_DODO = Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PRODUCT_ID);

const dodoClient = IS_LIVE_DODO
  ? new DodoPayments({
      bearerToken: process.env.DODO_PAYMENTS_API_KEY,
      environment: process.env.DODO_ENVIRONMENT === 'live_mode' ? 'live_mode' : 'test_mode',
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

function createDownloadToken(purchaseId, email) {
  const payload = {
    pid: purchaseId,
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
  // Local test transport that builds the complete RFC822 message without external SMTP
  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendConfirmationEmail({ email, licenseKey, downloadUrl, paymentId }) {
  const transporter = createMailTransport();
  const from = process.env.EMAIL_FROM || 'Kairo <no-reply@kairo.app>';
  const subject = 'Your Kairo for Windows Purchase & License Key';

  const text = [
    'Your Kairo purchase was successful!',
    '',
    `Customer Email: ${email}`,
    'Plan: Kairo for Windows — Lifetime Access ($9.99 one-time)',
    `Payment ID: ${paymentId}`,
    '',
    `License Key: ${licenseKey}`,
    '',
    `Download Kairo for Windows (${INSTALLER_FILENAME}):`,
    downloadUrl,
    '',
    'Activation Instructions:',
    `1. Run ${INSTALLER_FILENAME} on Windows 10 or Windows 11 (64-bit).`,
    '2. Launch Kairo from your Desktop or Start Menu.',
    '3. Enter your License Key when prompted to activate Lifetime Access.',
  ].join('\n');

  const html = `
    <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0B1221;">
      <h2 style="margin:0 0 8px;color:#0B1221;">Your Kairo purchase was successful!</h2>
      <p style="margin:0 0 16px;color:#475569;">Thank you for purchasing <strong>Kairo for Windows (Lifetime Access — $9.99)</strong>.</p>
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
        <li>Open Kairo from your Desktop or Start Menu.</li>
        <li>Paste your License Key above to activate Lifetime Access.</li>
      </ol>
    </div>
  `;

  const info = await transporter.sendMail({ from, to: email, subject, text, html });

  // Persist email log for verification
  const emails = readJsonStore(EMAILS_FILE, []);
  emails.push({
    id: crypto.randomUUID(),
    to: email,
    subject,
    licenseKey,
    downloadUrl,
    paymentId,
    sentAt: new Date().toISOString(),
    transport: process.env.SMTP_HOST ? 'smtp' : 'local_json_spool',
    messageId: info.messageId,
  });
  writeJsonStore(EMAILS_FILE, emails);

  return info;
}

const app = express();
app.use(cors({ origin: true, credentials: true }));

/**
 * 1. Dodo Payments Webhook (MUST use raw body BEFORE express.json)
 */
app.post(
  '/api/webhooks/dodo',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
    const headers = {
      'webhook-id': String(req.headers['webhook-id'] || ''),
      'webhook-signature': String(req.headers['webhook-signature'] || ''),
      'webhook-timestamp': String(req.headers['webhook-timestamp'] || ''),
    };

    let event;
    try {
      const wh = new Webhook(DODO_WEBHOOK_KEY);
      event = wh.verify(rawBody, headers);
    } catch (err) {
      console.error('[Webhook] Signature verification failed:', err.message);
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const eventType = event?.type;
    if (eventType !== 'payment.succeeded') {
      return res.status(200).json({ received: true, ignored: eventType });
    }

    const data = event.data || {};
    const paymentId = data.payment_id || data.id || `pay_${crypto.randomUUID()}`;
    const sessionId =
      data.checkout_session_id || data.session_id || data.metadata?.session_id || null;
    const customerEmail =
      data.customer?.email || data.customer_email || data.metadata?.email || '';

    if (!customerEmail) {
      return res.status(400).json({ error: 'Missing customer email in webhook payload' });
    }

    const store = readJsonStore(PURCHASES_FILE, { processedWebhookIds: [], purchases: [] });

    // Idempotency check by webhook-id or paymentId
    if (
      (headers['webhook-id'] && store.processedWebhookIds.includes(headers['webhook-id'])) ||
      store.purchases.some((p) => p.paymentId === paymentId && p.status === 'paid')
    ) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    let purchase = store.purchases.find(
      (p) => (sessionId && p.sessionId === sessionId) || p.paymentId === paymentId
    );

    const licenseKey = purchase?.licenseKey || generateLicenseKey();
    const purchaseId = purchase?.id || `pur_${crypto.randomUUID()}`;
    const downloadToken = createDownloadToken(purchaseId, customerEmail);
    const downloadPath = `/api/download?token=${encodeURIComponent(downloadToken)}`;
    const fullDownloadUrl = `${APP_URL}${downloadPath}`;

    if (purchase) {
      purchase.status = 'paid';
      purchase.paymentId = paymentId;
      purchase.email = customerEmail;
      purchase.licenseKey = licenseKey;
      purchase.downloadToken = downloadToken;
      purchase.paidAt = new Date().toISOString();
    } else {
      purchase = {
        id: purchaseId,
        sessionId,
        paymentId,
        email: customerEmail,
        status: 'paid',
        amount: 999,
        currency: 'USD',
        licenseType: 'Lifetime access',
        licenseKey,
        downloadToken,
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      };
      store.purchases.push(purchase);
    }

    if (headers['webhook-id']) {
      store.processedWebhookIds.push(headers['webhook-id']);
    }
    writeJsonStore(PURCHASES_FILE, store);

    try {
      await sendConfirmationEmail({
        email: customerEmail,
        licenseKey,
        downloadUrl: fullDownloadUrl,
        paymentId,
      });
    } catch (emailErr) {
      console.error('[Email] Failed to send confirmation email:', emailErr);
    }

    return res.status(200).json({ received: true, purchaseId, paymentId });
  }
);

// Parse JSON for all other routes
app.use(express.json());

/**
 * 2. Create Dodo Payments Checkout Session (Guest Checkout)
 */
app.post('/api/checkout', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const store = readJsonStore(PURCHASES_FILE, { processedWebhookIds: [], purchases: [] });

  if (IS_LIVE_DODO && dodoClient) {
    try {
      const session = await dodoClient.checkoutSessions.create({
        product_cart: [{ product_id: process.env.DODO_PRODUCT_ID, quantity: 1 }],
        customer: { email, ...(name ? { name } : {}) },
        return_url: `${APP_URL}/?checkout=return`,
        metadata: { email, product: 'kairo_windows_lifetime' },
      });

      store.purchases.push({
        id: `pur_${crypto.randomUUID()}`,
        sessionId: session.session_id,
        paymentId: null,
        email,
        status: 'pending',
        amount: 999,
        currency: 'USD',
        licenseType: 'Lifetime access',
        licenseKey: null,
        downloadToken: null,
        createdAt: new Date().toISOString(),
      });
      writeJsonStore(PURCHASES_FILE, store);

      return res.json({
        mode: 'dodo',
        sessionId: session.session_id,
        checkoutUrl: session.checkout_url,
      });
    } catch (err) {
      console.error('[Dodo] Checkout creation failed:', err);
      return res.status(502).json({ error: 'Unable to initialize Dodo Payments checkout.' });
    }
  }

  // Local test mode (still requires webhook verification before license/download)
  const sessionId = `sess_test_${crypto.randomBytes(8).toString('hex')}`;
  store.purchases.push({
    id: `pur_${crypto.randomUUID()}`,
    sessionId,
    paymentId: null,
    email,
    status: 'pending',
    amount: 999,
    currency: 'USD',
    licenseType: 'Lifetime access',
    licenseKey: null,
    downloadToken: null,
    createdAt: new Date().toISOString(),
  });
  writeJsonStore(PURCHASES_FILE, store);

  return res.json({
    mode: 'local_test',
    sessionId,
    checkoutUrl: null,
  });
});

/**
 * 3. Local Test Only: Sign & dispatch a real Standard Webhooks `payment.succeeded` event
 *    to `/api/webhooks/dodo` when live Dodo keys are not configured.
 */
app.post('/api/test/simulate-dodo-webhook', async (req, res) => {
  if (IS_LIVE_DODO) {
    return res.status(403).json({ error: 'Disabled when live Dodo Payments API key is set.' });
  }

  const sessionId = String(req.body?.sessionId || '').trim();
  const store = readJsonStore(PURCHASES_FILE, { processedWebhookIds: [], purchases: [] });
  const pending = store.purchases.find((p) => p.sessionId === sessionId);

  if (!pending) {
    return res.status(404).json({ error: 'Checkout session not found.' });
  }

  const paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
  const payload = JSON.stringify({
    business_id: 'bus_kairo_test',
    type: 'payment.succeeded',
    timestamp: new Date().toISOString(),
    data: {
      payment_id: paymentId,
      checkout_session_id: sessionId,
      total_amount: 999,
      currency: 'USD',
      status: 'succeeded',
      customer: {
        email: pending.email,
      },
      metadata: {
        session_id: sessionId,
        email: pending.email,
      },
    },
  });

  const wh = new Webhook(DODO_WEBHOOK_KEY);
  const msgId = `msg_${crypto.randomUUID()}`;
  const timestamp = new Date();
  const signature = wh.sign(msgId, timestamp, payload);

  const webhookRes = await fetch(`http://127.0.0.1:${PORT}/api/webhooks/dodo`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'webhook-id': msgId,
      'webhook-timestamp': String(Math.floor(timestamp.getTime() / 1000)),
      'webhook-signature': signature,
    },
    body: payload,
  });

  if (!webhookRes.ok) {
    const errText = await webhookRes.text();
    return res.status(500).json({ error: `Webhook dispatch failed: ${errText}` });
  }

  return res.json({ ok: true, sessionId, paymentId });
});

/**
 * 4. Verify Purchase Status (Never generates a license on redirect; reads webhook-verified DB)
 */
app.get('/api/purchase', (req, res) => {
  const sessionId = String(req.query.session_id || '').trim();
  const paymentId = String(req.query.payment_id || '').trim();

  if (!sessionId && !paymentId) {
    return res.status(400).json({ error: 'session_id or payment_id is required.' });
  }

  const store = readJsonStore(PURCHASES_FILE, { processedWebhookIds: [], purchases: [] });
  const purchase = store.purchases.find(
    (p) => (sessionId && p.sessionId === sessionId) || (paymentId && p.paymentId === paymentId)
  );

  if (!purchase) {
    return res.status(404).json({ error: 'Purchase record not found.' });
  }

  if (purchase.status !== 'paid' || !purchase.licenseKey || !purchase.downloadToken) {
    return res.json({
      status: 'pending',
      email: purchase.email,
      message: 'Waiting for server-side payment webhook confirmation...',
    });
  }

  return res.json({
    status: 'paid',
    email: purchase.email,
    paymentId: purchase.paymentId,
    licenseKey: purchase.licenseKey,
    licenseType: 'Lifetime access',
    amountFormatted: '$9.99',
    installerFilename: INSTALLER_FILENAME,
    downloadUrl: `/api/download?token=${encodeURIComponent(purchase.downloadToken)}`,
  });
});

/**
 * 5. Protected Windows Installer Download (Requires valid signed token from verified purchase)
 */
app.get('/api/download', (req, res) => {
  const token = String(req.query.token || '').trim();
  const payload = verifyDownloadToken(token);

  if (!payload) {
    return res.status(403).json({
      error: 'Unauthorized: A verified Kairo purchase is required to download the Windows installer.',
    });
  }

  const store = readJsonStore(PURCHASES_FILE, { processedWebhookIds: [], purchases: [] });
  const purchase = store.purchases.find(
    (p) => p.id === payload.pid && p.email === payload.email && p.status === 'paid'
  );

  if (!purchase) {
    return res.status(403).json({
      error: 'Unauthorized: Verified paid purchase record not found.',
    });
  }

  if (INSTALLER_STORAGE_URL) {
    return res.redirect(302, INSTALLER_STORAGE_URL);
  }

  if (!fs.existsSync(INSTALLER_PATH)) {
    return res.status(404).json({ error: 'Windows installer package not found on server.' });
  }

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${INSTALLER_FILENAME}"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(INSTALLER_PATH);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    dodoMode: IS_LIVE_DODO ? 'dodo' : 'local_test',
    installerReady: Boolean(INSTALLER_STORAGE_URL) || fs.existsSync(INSTALLER_PATH),
  });
});

// Serve built frontend in production if dist/ exists
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}

app.listen(PORT, () => {
  console.log(`[Kairo Server] Listening on http://localhost:${PORT} (mode: ${IS_LIVE_DODO ? 'dodo' : 'local_test'})`);
});
