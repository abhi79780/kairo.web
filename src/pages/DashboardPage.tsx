import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Laptop,
  Loader2,
  LogOut,
  ShieldAlert,
  Trash2,
  User,
} from 'lucide-react';
import { LegalLayout } from '../components/LegalLayout';
import { KairoAppIcon, WindowsLogo } from '../components/KairoBrand';
import { useAuth } from '../context/AuthContext';
import { SITE_CONFIG } from '../config/site';
import {
  triggerInstallerDownload,
  type EntitlementData,
} from '../lib/entitlement';

interface DashboardPageProps {
  onBuyClick: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onBuyClick }) => {
  const {
    user,
    loading: authLoading,
    entitlement: data,
    entitlementLoading: loading,
    entitlementError: error,
    refreshEntitlement,
    setEntitlementData,
    logout,
    getIdToken,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intentHandledRef = useRef<boolean>(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const loadEntitlement = useCallback(async () => {
    await refreshEntitlement(true);
  }, [refreshEntitlement]);

  useEffect(() => {
    if (!authLoading && !user) {
      const nextTarget = searchParams.get('intent')
        ? `/dashboard?intent=${encodeURIComponent(searchParams.get('intent')!)}`
        : '/dashboard';
      navigate(`/login?next=${encodeURIComponent(nextTarget)}`, {
        replace: true,
      });
      return;
    }
    if (user && !data && !loading && !error) {
      void refreshEntitlement(false);
    }
  }, [authLoading, user, data, loading, error, navigate, searchParams, refreshEntitlement]);

  useEffect(() => {
    if (
      searchParams.get('intent') !== 'download' ||
      intentHandledRef.current ||
      loading ||
      !user
    ) {
      return;
    }

    if (error) {
      intentHandledRef.current = true;
      navigate('/dashboard', { replace: true });
      return;
    }

    if (!data) return;

    intentHandledRef.current = true;
    if (data.entitlement === 'active' && data.hasLifetimeAccess && data.downloadUrl) {
      triggerInstallerDownload(
        data.downloadUrl,
        data.installerFilename || SITE_CONFIG.installerFilename
      );
    } else if (data.entitlement === 'none') {
      onBuyClick();
    }
    navigate('/dashboard', { replace: true });
  }, [searchParams, loading, user, error, data, navigate, onBuyClick]);

  const handleDeactivateDevice = async (deviceId: string) => {
    const token = await getIdToken();
    if (!token) return;
    setDeactivatingId(deviceId);
    try {
      const res = await fetch('/api/auth/device/deactivate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ deviceId }),
      });
      const json = await res.json();
      if (res.ok && data) {
        const next: EntitlementData = { ...data, devices: json.devices || [] };
        setEntitlementData(next);
      }
    } finally {
      setDeactivatingId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (authLoading || (!user && loading)) {
    return (
      <LegalLayout title="Account Dashboard" onBuyClick={onBuyClick}>
        <div className="py-16 text-center">
          <Loader2 className="h-8 w-8 text-[#1E6BFF] animate-spin mx-auto" />
        </div>
      </LegalLayout>
    );
  }

  return (
    <LegalLayout
      title="Kairo Account Dashboard"
      subtitle="Manage your Kairo Lifetime entitlement, Windows download, and registered devices."
      onBuyClick={onBuyClick}
    >
      {/* Account Summary Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <KairoAppIcon withTile size={34} />
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <User className="h-3.5 w-3.5 text-[#1E6BFF]" />
              <span>Account Email</span>
            </div>
            <div className="text-lg font-extrabold text-[#0B1221] mt-0.5">
              {data?.email || user?.email}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadEntitlement()}
            className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Purchase & Lifetime Access Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200/90 p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Purchase &amp; Lifetime Access Status
          </div>

          {loading ? (
            <div className="py-4 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#1E6BFF]" />
              Checking entitlement...
            </div>
          ) : data?.hasLifetimeAccess ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Lifetime Access Active
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Your account owns <strong>{SITE_CONFIG.productName}</strong>. Sign in
                to the Kairo Windows desktop app with this email and password to unlock
                automatically.
              </p>
              {data.purchasedAt && (
                <p className="text-xs text-slate-500">
                  Purchased: {new Date(data.purchasedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          ) : data?.entitlement === 'revoked' ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                <ShieldAlert className="h-3.5 w-3.5" />
                Purchase Refunded / Revoked
              </div>
              <p className="text-sm text-slate-700">
                Your previous order was refunded or revoked. You can purchase a new
                lifetime license below.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/80 px-3 py-1 text-xs font-bold text-slate-700">
                No Active Purchase
              </div>
              <p className="text-sm text-slate-600">
                Purchase {SITE_CONFIG.productName} ({SITE_CONFIG.productPrice} one-time)
                to unlock the Windows desktop assistant.
              </p>
            </div>
          )}
        </div>

        {/* Download Kairo Card */}
        <div className="rounded-2xl bg-[#070C18] text-white border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA] mb-2">
              Windows Desktop Installer
            </div>
            <h2 className="text-xl font-extrabold text-white">
              {SITE_CONFIG.installerFilename}
            </h2>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Version {SITE_CONFIG.appVersion} • Windows 10 &amp; Windows 11 (64-bit).
              Sign in inside the app after installation to unlock.
            </p>
          </div>

          <div className="mt-5">
            {data?.hasLifetimeAccess && data.downloadUrl ? (
              <a
                href={data.downloadUrl}
                download={data.installerFilename}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 px-5 text-sm shadow-lg transition"
              >
                <WindowsLogo size={15} />
                Download Kairo ({data.installerFilename})
              </a>
            ) : (
              <button
                type="button"
                onClick={onBuyClick}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] text-white font-semibold py-3 px-5 text-sm shadow-lg transition cursor-pointer"
              >
                <WindowsLogo size={15} />
                Buy Kairo — {SITE_CONFIG.productPrice}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Device Management Section */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B1221]">Device Management</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Windows PCs linked to your Kairo account.
            </p>
          </div>
          <Link
            to="/download"
            className="text-xs font-semibold text-[#1E6BFF] hover:underline"
          >
            Installation Guide
          </Link>
        </div>

        {!data?.devices || data.devices.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-xs text-slate-600">
            No Windows devices registered yet. Install Kairo and sign in with your
            account to link your PC automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 border border-slate-200/80 rounded-xl">
            {data.devices.map((dev) => (
              <div
                key={dev.deviceId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2FF] text-[#1E6BFF]">
                    <Laptop className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0B1221]">
                      {dev.deviceName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {dev.platform} • Last active:{' '}
                      {new Date(dev.lastSeenAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={deactivatingId === dev.deviceId}
                  onClick={() => handleDeactivateDevice(dev.deviceId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition cursor-pointer"
                >
                  {deactivatingId === dev.deviceId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Deactivate
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </LegalLayout>
  );
};
