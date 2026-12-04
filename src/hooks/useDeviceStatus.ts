import { useEffect, useState } from 'react';
import { usePrefs } from '@/lib/prefs';

export interface BatteryStatus {
  readonly level: number | null; // 0..1, null if unsupported
  readonly charging: boolean;
}

interface BatteryManagerLike extends EventTarget {
  readonly level: number;
  readonly charging: boolean;
}

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryManagerLike>;
};

/** Real battery level (Battery Status API; Chrome/Android). Shared with family during SOS. */
export function useBattery(): BatteryStatus {
  const [status, setStatus] = useState<BatteryStatus>({
    level: null,
    charging: false,
  });
  useEffect(() => {
    const nav = navigator as NavigatorWithBattery;
    if (!nav.getBattery) return;
    let battery: BatteryManagerLike | null = null;
    let active = true;
    const update = () => {
      if (battery && active)
        setStatus({ level: battery.level, charging: battery.charging });
    };
    void nav
      .getBattery()
      .then((b) => {
        battery = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      battery?.removeEventListener('levelchange', update);
      battery?.removeEventListener('chargingchange', update);
    };
  }, []);
  return status;
}

export type NetworkQuality = 'good' | 'weak' | 'offline';

interface NetworkInformationLike extends EventTarget {
  readonly effectiveType?: string;
  readonly downlink?: number;
}

type NavigatorWithConnection = Navigator & {
  connection?: NetworkInformationLike;
};

export interface NetworkStatus {
  readonly quality: NetworkQuality;
  /** e.g. "4G", "2G", "Offline" */
  readonly label: string;
  /** 0..4 signal bars */
  readonly bars: number;
}

function readNetwork(override: 'auto' | 'weak' | 'offline'): NetworkStatus {
  if (override === 'offline' || !navigator.onLine) {
    return { quality: 'offline', label: 'No network', bars: 0 };
  }
  if (override === 'weak') {
    return { quality: 'weak', label: '2G', bars: 1 };
  }
  const conn = (navigator as NavigatorWithConnection).connection;
  const type = conn?.effectiveType;
  if (type === 'slow-2g' || type === '2g')
    return { quality: 'weak', label: '2G', bars: 1 };
  if (type === '3g') return { quality: 'good', label: '3G', bars: 2 };
  return { quality: 'good', label: type === '4g' ? '4G' : 'Online', bars: 4 };
}

/** Real network quality (online/offline + Network Information API), with demo override. */
export function useNetworkStatus(): NetworkStatus {
  const { network } = usePrefs();
  const [status, setStatus] = useState<NetworkStatus>(() =>
    readNetwork(network)
  );
  useEffect(() => {
    const update = () => {
      setStatus(readNetwork(network));
    };
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const conn = (navigator as NavigatorWithConnection).connection;
    conn?.addEventListener('change', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      conn?.removeEventListener('change', update);
    };
  }, [network]);
  return status;
}

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => {
      window.clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}
