import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createPolar, webhooks } from '@polar-sh/sdk/2026-10';
import nodemailer from 'nodemailer';

export interface OrderAuditEntry {
  event: string;
  webhookId?: string;
  refundId?: string | null;
  reason?: string;
  at: string;
}

export interface OrderRecord {
  orderId: string | null;
  checkoutId: string | null;
  productId: string;
  customerId?: string | null;
  email: string | null;
  status: 'pending' | 'paid' | 'refunded';
  amount: number;
  currency: string;
  licenseKey: string | null;
  licenseSource?: 'polar_benefit';
  licenseStatus: 'pending' | 'active' | 'revoked';
  downloadToken: string | null;
  createdAt: string;
  paidAt?: string;
  refundedAt?: string;
  emailSentAt?: string;
  auditLog: OrderAuditEntry[];
}

export interface OrderStore {
  processedWebhookIds: string[];
  orders: OrderRecord[];
}

const TMP_STORE_PATH = path.join('/tmp', 'kairo-polar-orders.json');
const LOCAL_STORE_PATH = path.join(process.cwd(), 'server', 'data', 'orders.json');

/**
 * Explicit environment selection so Sandbox and Production credentials
 * are strictly isolated and never mixed or silently fallen back.
 */
export function getPolarConfig() {
  const explicitMode = (
    process.env.POLAR_MODE ||
    process.env.POLAR_SERVER ||
    ''
  )
    .trim()
    .toLowerCase();

  const sandboxServerVal = (process.env.POLAR_SANDBOX_SERVER || '')
    .trim()
    .toLowerCase();

  const sandboxActive =
    explicitMode === 'sandbox' ||
    sandboxServerVal === 'sandbox' ||
    sandboxServerVal === 'true' ||
    sandboxServerVal === '1' ||
    sandboxServerVal.includes('sandbox-api.polar.sh');

  const server: 'sandbox' | 'production' = sandboxActive ? 'sandbox' : 'production';

  const accessTokenName = sandboxActive
    ? 'POLAR_SANDBOX_ACCESS_TOKEN'
    : 'POLAR_ACCESS_TOKEN';
  const webhookSecretName = sandboxActive
    ? 'POLAR_SANDBOX_WEBHOOK_SECRET'
    : 'POLAR_WEBHOOK_SECRET';
  const productIdName = sandboxActive
    ? 'POLAR_SANDBOX_PRODUCT_ID'
    : 'POLAR_PRODUCT_ID';

  const accessToken = (process.env[accessTokenName] || '').trim();
  const webhookSecret = (process.env[webhookSecretName] || '').trim();
  const productId = (process.env[productIdName] || '').trim();

  const missingCheckoutVars: string[] = [];
  if (!accessToken) missingCheckoutVars.push(accessTokenName);
  if (!productId) missingCheckoutVars.push(productIdName);

  const missingWebhookVars: string[] = [];
  if (!webhookSecret) missingWebhookVars.push(webhookSecretName);

  const successUrl = process.env.POLAR_SUCCESS_URL || '';
  const licenseBenefitId = process.env.POLAR_LICENSE_BENEFIT_ID || '';
  const installerFilename = process.env.INSTALLER_FILENAME || 'Kairo-Windows-Installer.zip';
  const installerStorageUrl = process.env.INSTALLER_STORAGE_URL || '';
  const downloadSecret =
    process.env.DOWNLOAD_SECRET ||
    crypto
      .createHash('sha256')
      .update(`kairo-dl-${webhookSecret || accessToken || 'local-dev'}`)
      .digest('hex');

  return {
    server,
    accessToken,
    webhookSecret,
    productId,
    missingCheckoutVars,
    missingWebhookVars,
    successUrl,
    licenseBenefitId,
    installerFilename,
    installerStorageUrl,
    downloadSecret,
  } as const;
}

export function getPolarClient() {
  const cfg = getPolarConfig();
  if (!cfg.accessToken) return null;
  return createPolar({
    accessToken: cfg.accessToken,
    environment: cfg.server,
  });
}

function getKvCredentials() {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return url && token ? { url, token } : null;
}

export async function readStore(): Promise<OrderStore> {
  const kv = getKvCredentials();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/kairo_orders_store`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (res.ok) {
        const body = (await res.json()) as { result?: string | null };
        if (body.result) {
          return JSON.parse(body.result) as OrderStore;
        }
      }
    } catch {
      // fall through to filesystem
    }
  }

  const targetPath = fs.existsSync(LOCAL_STORE_PATH)
    ? LOCAL_STORE_PATH
    : TMP_STORE_PATH;
  try {
    if (fs.existsSync(targetPath)) {
      return JSON.parse(fs.readFileSync(targetPath, 'utf8')) as OrderStore;
    }
  } catch {
    // ignore parse errors
  }
  return { processedWebhookIds: [], orders: [] };
}

export async function writeStore(store: OrderStore): Promise<void> {
  const kv = getKvCredentials();
  if (kv) {
    try {
      await fetch(`${kv.url}/set/kairo_orders_store`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(store)),
      });
    } catch {
      // continue to filesystem fallback
    }
  }

  try {
    const dir = path.dirname(LOCAL_STORE_PATH);
    if (fs.existsSync(dir)) {
      fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
      return;
    }
  } catch {
    // Vercel filesystem outside /tmp is read-only
  }

  try {
    fs.writeFileSync(TMP_STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export function createDownloadToken(orderId: string, email: string): string {
  const { downloadSecret } = getPolarConfig();
  const payload = {
    oid: orderId,
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', downloadSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyDownloadToken(
  token: string
): { oid: string; email: string; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const { downloadSecret } = getPolarConfig();
  const expectedSig = crypto
    .createHmac('sha256', downloadSecret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { oid: string; email: string; exp: number };
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export interface ActivationTokenPayload {
  kid: string;
  aid: string;
  did: string;
  env: 'sandbox' | 'production';
  iat: number;
}

export function createActivationToken(payload: ActivationTokenPayload): string {
  const { downloadSecret } = getPolarConfig();
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', downloadSecret)
    .update(`act.${encoded}`)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyActivationToken(token: string): ActivationTokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const { downloadSecret } = getPolarConfig();
  const expectedSig = crypto
    .createHmac('sha256', downloadSecret)
    .update(`act.${encoded}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ActivationTokenPayload;
  } catch {
    return null;
  }
}

export async function resolvePolarOrganizationId(): Promise<string | null> {
  if (process.env.POLAR_ORGANIZATION_ID) {
    return process.env.POLAR_ORGANIZATION_ID.trim();
  }
  const polar = getPolarClient();
  const cfg = getPolarConfig();
  if (!polar || !cfg.productId) return null;

  try {
    const product = (await polar.products.get(cfg.productId)) as unknown as {
      organization_id?: string;
    };
    return product?.organization_id || null;
  } catch {
    return null;
  }
}

/**
 * Retrieve the Polar-generated license key from benefit grant properties
 * or Polar's License Keys API. Never fabricates fake license keys.
 */
export async function resolvePolarLicenseKey(orderData: {
  customer_id?: string | null;
  benefit_id?: string | null;
  properties?: { license_key_id?: string; display_key?: string } | null;
}): Promise<{ licenseKey: string | null; licenseSource?: 'polar_benefit' }> {
  if (orderData?.properties?.display_key) {
    return {
      licenseKey: orderData.properties.display_key,
      licenseSource: 'polar_benefit',
    };
  }

  const polar = getPolarClient();
  const cfg = getPolarConfig();

  if (polar && orderData?.customer_id) {
    try {
      const benefitId = orderData.benefit_id || cfg.licenseBenefitId || undefined;
      const list = await polar.licenseKeys.list(
        benefitId ? { benefit_id: benefitId } : {}
      );
      const items =
        (
          list as unknown as {
            result?: {
              items?: Array<{ customer_id?: string; status?: string; key?: string }>;
            };
            items?: Array<{ customer_id?: string; status?: string; key?: string }>;
          }
        )?.result?.items ||
        (
          list as unknown as {
            items?: Array<{ customer_id?: string; status?: string; key?: string }>;
          }
        )?.items ||
        [];

      const match = items.find(
        (item) =>
          item.customer_id === orderData.customer_id &&
          item.status === 'granted' &&
          Boolean(item.key)
      );
      if (match?.key) {
        return { licenseKey: match.key, licenseSource: 'polar_benefit' };
      }
    } catch (err) {
      console.warn(
        '[Polar] License key lookup failed:',
        err instanceof Error ? err.message : err
      );
    }
  }

  return { licenseKey: null };
}

export async function sendLicenseEmail({
  email,
  licenseKey,
  downloadUrl,
  orderId,
}: {
  email: string;
  licenseKey: string;
  downloadUrl: string;
  orderId: string;
}) {
  const { installerFilename } = getPolarConfig();
  const from = process.env.EMAIL_FROM || 'Kairo AI <team.kairo.app@gmail.com>';
  const subject = 'Your Kairo Lifetime License & Windows Download';

  const transporter =
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        })
      : nodemailer.createTransport({ jsonTransport: true });

  const text = [
    'Thank you for purchasing Kairo for Windows!',
    '',
    `Order ID: ${orderId}`,
    `Customer Email: ${email}`,
    'Product: Kairo Lifetime License ($9.99 USD one-time)',
    '',
    `License Key: ${licenseKey}`,
    '',
    `Download Kairo for Windows (${installerFilename}):`,
    downloadUrl,
    '',
    'Activation Instructions:',
    `1. Run ${installerFilename} on Windows 10 or Windows 11 (64-bit).`,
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
          Download for Windows (${installerFilename})
        </a>
      </p>
      <h3 style="font-size:14px;margin:16px 0 6px;">Activation Instructions</h3>
      <ol style="margin:0;padding-left:18px;color:#475569;font-size:13px;line-height:1.6;">
        <li>Run <strong>${installerFilename}</strong> on Windows 10 or Windows 11 (64-bit).</li>
        <li>Launch Kairo from your Desktop or Start Menu.</li>
        <li>Enter your License Key above to activate Lifetime Access.</li>
      </ol>
    </div>
  `;

  return transporter.sendMail({ from, to: email, subject, text, html });
}

export async function readRawBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function readJsonBody<T = Record<string, unknown>>(
  req: IncomingMessage & { body?: unknown }
): Promise<T> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as T;
  }
  const raw = await readRawBody(req);
  if (!raw.length) return {} as T;
  return JSON.parse(raw.toString('utf8')) as T;
}

export function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export function getRequestOrigin(req: IncomingMessage): string {
  const proto = String(req.headers['x-forwarded-proto'] || 'https');
  const host = String(
    req.headers['x-forwarded-host'] || req.headers.host || 'kairo-nine-xi.vercel.app'
  );
  return process.env.APP_URL || `${proto}://${host}`;
}

export { webhooks };
