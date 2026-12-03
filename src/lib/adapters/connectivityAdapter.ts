export interface ConnectivityProvider {
  readonly isOnline: () => boolean;
  readonly subscribe: (listener: (online: boolean) => void) => () => void;
}

export const browserConnectivityProvider: ConnectivityProvider = {
  isOnline: () => {
    if (typeof navigator === 'undefined') {
      return true;
    }
    return navigator.onLine;
  },
  subscribe: (listener) => {
    if (typeof window === 'undefined') {
      return () => undefined;
    }
    const handleOnline = () => {
      listener(true);
    };
    const handleOffline = () => {
      listener(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  },
};
