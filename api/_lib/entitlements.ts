import fs from 'node:fs';
import path from 'node:path';
import { getAdminDb } from './firebaseAdmin.js';

export type EntitlementStatus = 'none' | 'active' | 'revoked';

export interface RegisteredDevice {
  deviceId: string;
  deviceName: string;
  platform: string;
  registeredAt: string;
  lastSeenAt: string;
}

export interface UserEntitlementRecord {
  uid: string;
  email: string;
  entitlement: EntitlementStatus;
  plan: 'kairo_lifetime' | null;
  polarOrderId: string | null;
  polarCheckoutId: string | null;
  polarCustomerId: string | null;
  purchasedAt: string | null;
  revokedAt: string | null;
  updatedAt: string;
  devices?: RegisteredDevice[];
}

export interface PolarOrderAuditRecord {
  orderId: string;
  checkoutId: string | null;
  uid: string | null;
  email: string;
  productId: string;
  status: 'paid' | 'refunded';
  amount: number;
  currency: string;
  emailSentAt?: string;
  auditLog: Array<{ event: string; webhookId?: string; reason?: string; at: string }>;
  updatedAt: string;
}

interface LocalFallbackDb {
  webhooks: Record<string, { eventType: string; processedAt: string }>;
  users: Record<string, UserEntitlementRecord>;
  orders: Record<string, PolarOrderAuditRecord>;
}

const FALLBACK_PATH = path.join('/tmp', 'kairo-entitlements.json');

function readFallbackDb(): LocalFallbackDb {
  try {
    if (fs.existsSync(FALLBACK_PATH)) {
      return JSON.parse(fs.readFileSync(FALLBACK_PATH, 'utf8')) as LocalFallbackDb;
    }
  } catch {
    // ignore
  }
  return { webhooks: {}, users: {}, orders: {} };
}

function writeFallbackDb(db: LocalFallbackDb): void {
  try {
    fs.writeFileSync(FALLBACK_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export async function isWebhookProcessed(webhookId: string): Promise<boolean> {
  if (!webhookId) return false;
  const db = await getAdminDb();
  if (db) {
    const doc = await db.collection('polar_webhooks').doc(webhookId).get();
    return doc.exists;
  }
  const local = readFallbackDb();
  return Boolean(local.webhooks[webhookId]);
}

export async function markWebhookProcessed(
  webhookId: string,
  eventType: string
): Promise<void> {
  if (!webhookId) return;
  const payload = {
    webhookId,
    eventType,
    processedAt: new Date().toISOString(),
  };
  const db = await getAdminDb();
  if (db) {
    await db.collection('polar_webhooks').doc(webhookId).set(payload);
    return;
  }
  const local = readFallbackDb();
  local.webhooks[webhookId] = payload;
  writeFallbackDb(local);
}

export async function getUserEntitlement(
  uid: string,
  fallbackEmail = ''
): Promise<UserEntitlementRecord> {
  const db = await getAdminDb();
  if (db) {
    const userRef = db.collection('users').doc(uid);
    const snap = await userRef.get();
    const devicesSnap = await userRef.collection('devices').get();
    const devices = devicesSnap.docs.map((d) => d.data() as RegisteredDevice);

    if (!snap.exists) {
      return {
        uid,
        email: fallbackEmail,
        entitlement: 'none',
        plan: null,
        polarOrderId: null,
        polarCheckoutId: null,
        polarCustomerId: null,
        purchasedAt: null,
        revokedAt: null,
        updatedAt: new Date().toISOString(),
        devices,
      };
    }

    const data = snap.data() as UserEntitlementRecord;
    return {
      ...data,
      uid,
      email: data.email || fallbackEmail,
      devices,
    };
  }

  const local = readFallbackDb();
  const existing = local.users[uid];
  if (!existing) {
    return {
      uid,
      email: fallbackEmail,
      entitlement: 'none',
      plan: null,
      polarOrderId: null,
      polarCheckoutId: null,
      polarCustomerId: null,
      purchasedAt: null,
      revokedAt: null,
      updatedAt: new Date().toISOString(),
      devices: [],
    };
  }
  return existing;
}

export async function grantLifetimeEntitlement({
  uid,
  email,
  orderId,
  checkoutId,
  customerId,
  productId,
  amount,
  currency,
  webhookId,
}: {
  uid: string;
  email: string;
  orderId: string;
  checkoutId: string | null;
  customerId: string | null;
  productId: string;
  amount: number;
  currency: string;
  webhookId?: string;
}): Promise<{ alreadyPaid: boolean; order: PolarOrderAuditRecord }> {
  const now = new Date().toISOString();
  const db = await getAdminDb();

  if (db) {
    const orderRef = db.collection('polar_orders').doc(orderId);
    const existingOrder = await orderRef.get();
    if (existingOrder.exists && (existingOrder.data() as PolarOrderAuditRecord).status === 'paid') {
      return {
        alreadyPaid: true,
        order: existingOrder.data() as PolarOrderAuditRecord,
      };
    }

    const auditEntry: { event: string; webhookId?: string; at: string } = {
      event: 'order.paid',
      at: now,
    };
    if (webhookId) {
      auditEntry.webhookId = webhookId;
    }

    const orderRecord: PolarOrderAuditRecord = {
      orderId,
      checkoutId,
      uid,
      email,
      productId,
      status: 'paid',
      amount,
      currency,
      auditLog: [auditEntry],
      updatedAt: now,
    };

    await orderRef.set(orderRecord, { merge: true });
    await db
      .collection('users')
      .doc(uid)
      .set(
        {
          uid,
          email,
          entitlement: 'active',
          plan: 'kairo_lifetime',
          polarOrderId: orderId,
          polarCheckoutId: checkoutId,
          polarCustomerId: customerId,
          purchasedAt: now,
          revokedAt: null,
          updatedAt: now,
        },
        { merge: true }
      );

    return { alreadyPaid: false, order: orderRecord };
  }

  const local = readFallbackDb();
  if (local.orders[orderId]?.status === 'paid') {
    return { alreadyPaid: true, order: local.orders[orderId] };
  }

  const orderRecord: PolarOrderAuditRecord = {
    orderId,
    checkoutId,
    uid,
    email,
    productId,
    status: 'paid',
    amount,
    currency,
    auditLog: [{ event: 'order.paid', webhookId, at: now }],
    updatedAt: now,
  };
  local.orders[orderId] = orderRecord;

  const existingDevices = local.users[uid]?.devices || [];
  local.users[uid] = {
    uid,
    email,
    entitlement: 'active',
    plan: 'kairo_lifetime',
    polarOrderId: orderId,
    polarCheckoutId: checkoutId,
    polarCustomerId: customerId,
    purchasedAt: now,
    revokedAt: null,
    updatedAt: now,
    devices: existingDevices,
  };
  writeFallbackDb(local);

  return { alreadyPaid: false, order: orderRecord };
}

export async function markOrderEmailSent(orderId: string): Promise<void> {
  const now = new Date().toISOString();
  const db = await getAdminDb();
  if (db) {
    await db
      .collection('polar_orders')
      .doc(orderId)
      .set({ emailSentAt: now }, { merge: true });
    return;
  }
  const local = readFallbackDb();
  if (local.orders[orderId]) {
    local.orders[orderId].emailSentAt = now;
    writeFallbackDb(local);
  }
}

export async function revokeEntitlementByOrder({
  orderId,
  eventType,
  webhookId,
  reason,
}: {
  orderId: string;
  eventType: string;
  webhookId?: string;
  reason?: string;
}): Promise<string | null> {
  const now = new Date().toISOString();
  const db = await getAdminDb();

  if (db) {
    const orderRef = db.collection('polar_orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists) return null;

    const order = snap.data() as PolarOrderAuditRecord;
    const revokeEntry: {
      event: string;
      webhookId?: string;
      reason?: string;
      at: string;
    } = { event: eventType, at: now };
    if (webhookId) revokeEntry.webhookId = webhookId;
    if (reason) revokeEntry.reason = reason;
    const auditLog = [...(order.auditLog || []), revokeEntry];
    await orderRef.set(
      { status: 'refunded', auditLog, updatedAt: now },
      { merge: true }
    );

    if (order.uid) {
      await db
        .collection('users')
        .doc(order.uid)
        .set(
          {
            entitlement: 'revoked',
            revokedAt: now,
            updatedAt: now,
          },
          { merge: true }
        );
    }
    return order.uid;
  }

  const local = readFallbackDb();
  const order = local.orders[orderId];
  if (!order) return null;

  order.status = 'refunded';
  order.auditLog.push({ event: eventType, webhookId, reason, at: now });
  order.updatedAt = now;

  if (order.uid && local.users[order.uid]) {
    local.users[order.uid].entitlement = 'revoked';
    local.users[order.uid].revokedAt = now;
    local.users[order.uid].updatedAt = now;
  }
  writeFallbackDb(local);
  return order.uid;
}

export async function registerUserDevice(
  uid: string,
  device: { deviceId: string; deviceName: string; platform?: string }
): Promise<RegisteredDevice[]> {
  const now = new Date().toISOString();
  const db = await getAdminDb();

  if (db) {
    const devRef = db
      .collection('users')
      .doc(uid)
      .collection('devices')
      .doc(device.deviceId);
    const snap = await devRef.get();
    const record: RegisteredDevice = {
      deviceId: device.deviceId,
      deviceName: device.deviceName,
      platform: device.platform || 'windows',
      registeredAt: snap.exists
        ? (snap.data() as RegisteredDevice).registeredAt
        : now,
      lastSeenAt: now,
    };
    await devRef.set(record, { merge: true });
    const all = await db.collection('users').doc(uid).collection('devices').get();
    return all.docs.map((d) => d.data() as RegisteredDevice);
  }

  const local = readFallbackDb();
  const user = local.users[uid];
  if (!user) return [];
  const devices = user.devices || [];
  const idx = devices.findIndex((d) => d.deviceId === device.deviceId);
  const record: RegisteredDevice = {
    deviceId: device.deviceId,
    deviceName: device.deviceName,
    platform: device.platform || 'windows',
    registeredAt: idx >= 0 ? devices[idx].registeredAt : now,
    lastSeenAt: now,
  };
  if (idx >= 0) devices[idx] = record;
  else devices.push(record);
  user.devices = devices;
  writeFallbackDb(local);
  return devices;
}

export async function deactivateUserDevice(
  uid: string,
  deviceId: string
): Promise<RegisteredDevice[]> {
  const db = await getAdminDb();
  if (db) {
    await db
      .collection('users')
      .doc(uid)
      .collection('devices')
      .doc(deviceId)
      .delete();
    const all = await db.collection('users').doc(uid).collection('devices').get();
    return all.docs.map((d) => d.data() as RegisteredDevice);
  }

  const local = readFallbackDb();
  const user = local.users[uid];
  if (!user) return [];
  user.devices = (user.devices || []).filter((d) => d.deviceId !== deviceId);
  writeFallbackDb(local);
  return user.devices;
}
