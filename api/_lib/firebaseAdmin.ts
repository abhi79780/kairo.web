import type { IncomingMessage, ServerResponse } from 'node:http';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

let lastInitError: string | null = null;
let firestoreConfigured = false;

function normalizePrivateKey(raw: string): string {
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n').replace(/\r\n/g, '\n').trim();
}

export function isFirebaseAdminConfigured(): boolean {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return true;
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
  );
}

export function getFirebaseInitError(): string | null {
  return lastInitError;
}

export async function getFirebaseAdminApp() {
  try {
    console.info('[FirebaseInit] stage=import_app');
    const appMod = await import('firebase-admin/app');

    if (appMod.getApps().length > 0) {
      lastInitError = null;
      return appMod.getApp();
    }

    console.info('[FirebaseInit] stage=credential_init', {
      hasServiceAccountJson: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
      hasProjectId: Boolean(process.env.FIREBASE_PROJECT_ID),
      hasClientEmail: Boolean(process.env.FIREBASE_CLIENT_EMAIL),
      hasPrivateKey: Boolean(process.env.FIREBASE_PRIVATE_KEY),
    });

    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        lastInitError = 'FIREBASE_SERVICE_ACCOUNT_JSON is missing required fields.';
        return null;
      }
      lastInitError = null;
      return appMod.initializeApp({
        credential: appMod.cert({
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: normalizePrivateKey(parsed.private_key),
        }),
      });
    }

    const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
    const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
    const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || '');

    const missing: string[] = [];
    if (!projectId) missing.push('FIREBASE_PROJECT_ID');
    if (!clientEmail) missing.push('FIREBASE_CLIENT_EMAIL');
    if (!privateKey) missing.push('FIREBASE_PRIVATE_KEY');

    if (missing.length > 0) {
      lastInitError = `Missing Firebase Admin environment variable(s): ${missing.join(', ')}.`;
      return null;
    }

    lastInitError = null;
    return appMod.initializeApp({
      credential: appMod.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : 'Unknown initialization error';
    lastInitError = `Firebase Admin initialization failed: ${safeMsg}`;
    console.error('[FirebaseInit] Failed:', {
      message: safeMsg,
      stack: err instanceof Error ? err.stack?.slice(0, 600) : undefined,
    });
    return null;
  }
}

export async function getAdminAuth() {
  try {
    const app = await getFirebaseAdminApp();
    if (!app) return null;
    console.info('[FirebaseInit] stage=auth_init');
    const authMod = await import('firebase-admin/auth');
    return authMod.getAuth(app);
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : 'Failed to initialize Firebase Auth';
    lastInitError = `Firebase Auth initialization failed: ${safeMsg}`;
    console.error('[FirebaseInit] Auth init failed:', safeMsg);
    return null;
  }
}

export async function getAdminDb() {
  try {
    const app = await getFirebaseAdminApp();
    if (!app) return null;
    console.info('[FirebaseInit] stage=firestore_init');
    const fsMod = await import('firebase-admin/firestore');
    const db = fsMod.getFirestore(app);
    if (!firestoreConfigured) {
      try {
        db.settings({ ignoreUndefinedProperties: true });
      } catch {
        // settings() may only be called before first Firestore operation
      }
      firestoreConfigured = true;
    }
    return db;
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : 'Failed to initialize Firestore';
    console.error('[FirebaseInit] Firestore init failed:', safeMsg);
    return null;
  }
}

/**
 * Extracts and cryptographically verifies a Firebase ID token from
 * `Authorization: Bearer <token>` (or `bodyToken` fallback).
 * Never trusts a UID supplied directly by an unauthenticated client.
 */
export async function verifyFirebaseRequest(
  req: IncomingMessage,
  bodyToken?: string
): Promise<VerifiedFirebaseUser | null> {
  const auth = await getAdminAuth();
  if (!auth) {
    return null;
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const token = bearerToken || String(bodyToken || '').trim();

  if (!token) {
    return null;
  }

  try {
    const decoded = await auth.verifyIdToken(token, true);
    if (!decoded.uid) return null;
    return {
      uid: decoded.uid,
      email: (decoded.email || '').trim().toLowerCase(),
    };
  } catch (err) {
    console.warn(
      '[Firebase Auth] ID token verification failed:',
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

export function sendUnauthorized(res: ServerResponse, message = 'Authentication required.') {
  res.statusCode = 401;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ authenticated: false, error: message }));
}
