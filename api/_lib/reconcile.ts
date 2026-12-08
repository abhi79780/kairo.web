import { getPolarClient, getPolarConfig } from './polar.js';
import {
  getUserEntitlement,
  grantLifetimeEntitlement,
  type UserEntitlementRecord,
} from './entitlements.js';

export interface PolarOrderLike {
  id?: string;
  status?: string;
  paid?: boolean;
  refunded_amount?: number | null;
  refunded_at?: string | null;
  checkout_id?: string | null;
  product_id?: string;
  customer_id?: string | null;
  external_customer_id?: string | null;
  amount?: number;
  currency?: string;
  metadata?: { firebase_uid?: string; environment?: string } | null;
  customer?: { email?: string; external_id?: string | null } | null;
}

export interface PolarCheckoutLike {
  id?: string;
  status?: string;
  customer_email?: string | null;
  customer_id?: string | null;
  external_customer_id?: string | null;
  product_id?: string;
  amount?: number;
  currency?: string;
  metadata?: { firebase_uid?: string; environment?: string } | null;
}

export interface PolarClientLike {
  orders: {
    list: (query?: Record<string, unknown>) => Promise<unknown>;
  };
  checkouts: {
    get: (id: string) => Promise<unknown>;
  };
}

export interface ReconcileResult {
  reconciled: boolean;
  entitlement: UserEntitlementRecord;
  polarError: string | null;
  errorCode?: 'POLAR_API_ERROR' | 'FIRESTORE_WRITE_FAILED' | null;
}

function extractOrders(listRes: unknown): PolarOrderLike[] {
  const obj = listRes as {
    items?: PolarOrderLike[];
    result?: { items?: PolarOrderLike[] };
  } | null;
  return obj?.items || obj?.result?.items || [];
}

function isOrderPaidAndNotRefunded(order: PolarOrderLike): boolean {
  if (order.status === 'refunded' || order.refunded_at) return false;
  if (typeof order.refunded_amount === 'number' && order.refunded_amount > 0) {
    return false;
  }
  return order.paid === true || order.status === 'paid';
}

function resolveOrderUid(order: PolarOrderLike): string {
  return String(
    order.metadata?.firebase_uid ||
      order.customer?.external_id ||
      order.external_customer_id ||
      ''
  ).trim();
}

export async function reconcilePolarOrderForUser(params: {
  uid: string;
  email: string;
  checkoutId?: string;
  requestId?: string;
  polarClient?: PolarClientLike | null;
  productIdOverride?: string;
  getEntitlementFn?: typeof getUserEntitlement;
  grantEntitlementFn?: typeof grantLifetimeEntitlement;
}): Promise<ReconcileResult> {
  const {
    uid,
    email,
    checkoutId = '',
    requestId = 'reconcile',
    polarClient,
    productIdOverride,
    getEntitlementFn = getUserEntitlement,
    grantEntitlementFn = grantLifetimeEntitlement,
  } = params;

  const current = await getEntitlementFn(uid, email);
  if (current.entitlement === 'active' || current.entitlement === 'revoked') {
    return { reconciled: false, entitlement: current, polarError: null };
  }

  const cfg = getPolarConfig();
  const expectedProductId =
    productIdOverride !== undefined ? productIdOverride : cfg.productId;
  const polar =
    polarClient !== undefined
      ? polarClient
      : ((await getPolarClient()) as unknown as PolarClientLike | null);

  if (!polar) {
    const missing =
      cfg.missingCheckoutVars.length > 0
        ? cfg.missingCheckoutVars.join(', ')
        : cfg.server === 'production'
          ? 'POLAR_ACCESS_TOKEN'
          : 'POLAR_SANDBOX_ACCESS_TOKEN';
    return {
      reconciled: false,
      entitlement: current,
      polarError: `Missing required Polar ${cfg.server} environment variable(s): ${missing}.`,
      errorCode: 'POLAR_API_ERROR',
    };
  }

  try {
    // 1. Check authoritative Polar orders for this Firebase UID (works even without checkout_id)
    const listRes = await polar.orders.list({
      external_customer_id: uid,
      ...(expectedProductId ? { product_id: expectedProductId } : {}),
      limit: 10,
    });
    let orders = extractOrders(listRes);

    // 2. If checkoutId is provided and no order matched yet, also query by checkout_id
    if (orders.length === 0 && checkoutId) {
      const byCheckoutRes = await polar.orders.list({
        checkout_id: checkoutId,
        limit: 10,
      });
      orders = extractOrders(byCheckoutRes);
    }

    const validPaidOrder = orders.find((order) => {
      if (!order.id) return false;
      if (expectedProductId && order.product_id && order.product_id !== expectedProductId) {
        return false;
      }
      if (
        order.metadata?.environment &&
        order.metadata.environment !== cfg.server
      ) {
        return false;
      }
      if (!isOrderPaidAndNotRefunded(order)) return false;
      return resolveOrderUid(order) === uid;
    });

    if (validPaidOrder && validPaidOrder.id) {
      try {
        await grantEntitlementFn({
          uid,
          email: email || validPaidOrder.customer?.email || '',
          orderId: validPaidOrder.id,
          checkoutId: validPaidOrder.checkout_id || checkoutId || null,
          customerId: validPaidOrder.customer_id || null,
          productId: validPaidOrder.product_id || expectedProductId,
          amount: Number(validPaidOrder.amount ?? 999),
          currency: String(validPaidOrder.currency || 'USD').toUpperCase(),
        });
      } catch (fsErr) {
        const fsMsg =
          fsErr instanceof Error ? fsErr.message : 'Firestore entitlement write failed';
        console.error('[Polar Reconcile] Firestore write failed:', {
          requestId,
          uid,
          orderId: validPaidOrder.id,
          error: fsMsg.slice(0, 200),
        });
        return {
          reconciled: false,
          entitlement: current,
          polarError: `Firestore entitlement write failed: ${fsMsg}`,
          errorCode: 'FIRESTORE_WRITE_FAILED',
        };
      }
      const updated = await getEntitlementFn(uid, email);
      console.info('[Polar Reconcile] Entitlement activated from Polar order:', {
        requestId,
        uid,
        orderId: validPaidOrder.id,
        entitlement: updated.entitlement,
      });
      return { reconciled: true, entitlement: updated, polarError: null, errorCode: null };
    }

    // 3. Fallback: verify checkout directly if checkout_id is present and order hasn't materialized yet
    if (checkoutId && checkoutId !== '{CHECKOUT_ID}') {
      try {
        const checkout = (await polar.checkouts.get(checkoutId)) as PolarCheckoutLike;
        const checkoutUid = String(
          checkout?.metadata?.firebase_uid || checkout?.external_customer_id || ''
        ).trim();
        const productMatches =
          !expectedProductId ||
          !checkout?.product_id ||
          checkout.product_id === expectedProductId;

        if (
          (checkout?.status === 'succeeded' || checkout?.status === 'confirmed') &&
          checkoutUid === uid &&
          productMatches
        ) {
          const syntheticOrderId = `ord_chk_${checkoutId}`;
          await grantEntitlementFn({
            uid,
            email: email || checkout.customer_email || '',
            orderId: syntheticOrderId,
            checkoutId,
            customerId: checkout.customer_id || null,
            productId: checkout.product_id || expectedProductId,
            amount: Number(checkout.amount ?? 999),
            currency: String(checkout.currency || 'USD').toUpperCase(),
          });
          const updated = await getEntitlementFn(uid, email);
          console.info('[Polar Reconcile] Entitlement activated from Polar checkout:', {
            requestId,
            uid,
            checkoutId,
            orderId: syntheticOrderId,
            entitlement: updated.entitlement,
          });
          return { reconciled: true, entitlement: updated, polarError: null, errorCode: null };
        }
      } catch (chkErr) {
        const errObj = chkErr as { statusCode?: number; status?: number; message?: string };
        const status = errObj?.statusCode || errObj?.status;
        // Ignore 404 on stale/invalid checkout_id when orders.list already succeeded
        if (status !== 404) {
          throw chkErr;
        }
        console.warn('[Polar Reconcile] Checkout lookup returned 404:', {
          requestId,
          uid,
          checkoutId,
        });
      }
    }

    console.info('[Polar Reconcile] No paid order found yet for user:', {
      requestId,
      uid,
      hasCheckoutId: Boolean(checkoutId),
    });
    return { reconciled: false, entitlement: current, polarError: null, errorCode: null };
  } catch (err) {
    const errObj = err as {
      statusCode?: number;
      status?: number;
      body?: unknown;
      detail?: unknown;
      message?: string;
    };
    const status = errObj?.statusCode || errObj?.status || null;
    const rawDetail = errObj?.body ?? errObj?.detail ?? errObj?.message ?? 'Polar reconciliation request failed';
    const detailStr = (
      typeof rawDetail === 'string' ? rawDetail : JSON.stringify(rawDetail)
    ).slice(0, 200);
    const safeMsg = status
      ? `Polar ${cfg.server} API HTTP ${status}: ${detailStr}`
      : `Polar ${cfg.server} API error: ${detailStr}`;
    console.error('[Polar Reconcile] Temporary Polar API error:', {
      requestId,
      environment: cfg.server,
      vercelEnv: (process.env.VERCEL_ENV || 'local').trim() || 'local',
      uid,
      hasCheckoutId: Boolean(checkoutId),
      polarStatus: status,
      error: safeMsg,
    });
    return {
      reconciled: false,
      entitlement: current,
      polarError: safeMsg,
      errorCode: 'POLAR_API_ERROR',
    };
  }
}
