import type { IncomingMessage, ServerResponse } from 'node:http';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
  );
}

export function getFirebaseAdminApp() {
  if (getApps().length > 0) {
    return getApp();
  }
  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '')
    .replace(/\\n/g, '\n')
    .trim();

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

export function getAdminAuth() {
  const app = getFirebaseAdminApp();
  return app ? getAuth(app) : null;
}

export function getAdminDb() {
  const app = getFirebaseAdminApp();
  return app ? getFirestore(app) : null;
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
  const auth = getAdminAuth();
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
