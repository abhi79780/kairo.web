export type EntitlementStatus = 'active' | 'none' | 'revoked';

export interface RegisteredDevice {
  deviceId: string;
  deviceName: string;
  platform: string;
  registeredAt: string;
  lastSeenAt: string;
}

export interface EntitlementData {
  authenticated: boolean;
  uid: string;
  email: string;
  entitlement: EntitlementStatus;
  hasLifetimeAccess: boolean;
  plan: string | null;
  purchasedAt: string | null;
  revokedAt: string | null;
  devices: RegisteredDevice[];
  installerFilename: string;
  downloadUrl: string | null;
}

export type DownloadRouteAction =
  | { action: 'redirect_login'; to: string }
  | { action: 'download'; downloadUrl: string; filename: string }
  | { action: 'open_checkout' }
  | { action: 'show_revoked' }
  | { action: 'show_error'; message: string };

export const LOGIN_DOWNLOAD_REDIRECT = `/login?next=${encodeURIComponent(
  '/dashboard?intent=download'
)}`;

export function resolveDownloadAction(params: {
  isSignedIn: boolean;
  entitlementData: EntitlementData | null;
  error: string | null;
}): DownloadRouteAction {
  if (!params.isSignedIn) {
    return { action: 'redirect_login', to: LOGIN_DOWNLOAD_REDIRECT };
  }

  if (params.error || !params.entitlementData) {
    return {
      action: 'show_error',
      message:
        params.error ||
        'Unable to verify your Kairo entitlement right now. Please try again.',
    };
  }

  const data = params.entitlementData;

  if (data.entitlement === 'revoked') {
    return { action: 'show_revoked' };
  }

  if (data.entitlement === 'active' && data.hasLifetimeAccess) {
    if (!data.downloadUrl) {
      return {
        action: 'show_error',
        message:
          'Your lifetime access is active, but the download link could not be generated. Please retry.',
      };
    }
    return {
      action: 'download',
      downloadUrl: data.downloadUrl,
      filename: data.installerFilename || 'KairoSetup-1.00.exe',
    };
  }

  return { action: 'open_checkout' };
}

export async function fetchUserEntitlement(
  idToken: string
): Promise<EntitlementData> {
  const res = await fetch('/api/auth/entitlement', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({}),
  });

  const rawText = await res.text();
  const contentType = res.headers.get('content-type') || '';

  let json: EntitlementData & {
    error?: string;
    detail?: string;
    environment?: string;
  };
  if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
    json = JSON.parse(rawText) as EntitlementData & {
      error?: string;
      detail?: string;
      environment?: string;
    };
  } else {
    throw new Error(
      `Verification failed (HTTP ${res.status}): ${
        rawText.slice(0, 140) || 'Unable to verify account entitlement.'
      }`
    );
  }

  if (!res.ok) {
    const baseMsg = json.error || `Verification failed (HTTP ${res.status}).`;
    const extra = json.detail ? ` (${json.detail})` : '';
    throw new Error(`${baseMsg}${extra}`);
  }

  return json;
}

export function triggerInstallerDownload(
  downloadUrl: string,
  filename: string
): void {
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
