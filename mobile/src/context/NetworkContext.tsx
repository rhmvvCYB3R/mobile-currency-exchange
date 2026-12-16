import NetInfo from '@react-native-community/netinfo';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, getDefaultApiUrl } from '../services/api';
import { CachedRatesBundle, storage } from '../services/storage';
import { CurrentRatesResponse } from '../types/api';

interface NetworkContextValue {
  apiUrl: string;
  setApiUrl: (url: string) => Promise<void>;
  isOnline: boolean;
  backendReachable: boolean;
  ratesBundle: CachedRatesBundle | null;
  ratesLoading: boolean;
  refreshRates: (forceRefresh?: boolean) => Promise<void>;
  clearRatesCache: () => Promise<void>;
  checkBackendHealth: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextValue | undefined>(undefined);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [apiUrl, setApiUrlState] = useState<string>(getDefaultApiUrl());
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [backendReachable, setBackendReachable] = useState<boolean>(true);
  const [ratesBundle, setRatesBundle] = useState<CachedRatesBundle | null>(null);
  const [ratesLoading, setRatesLoading] = useState<boolean>(false);
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    storage.getApiUrl().then((saved) => {
      if (saved) setApiUrlState(saved);
    });
    storage.getRatesCache().then((cached) => {
      if (cached?.data?.rates?.length) {
        setRatesBundle((prev) => prev ?? cached);
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected) && state.isInternetReachable !== false;
      setIsOnline(connected);
    });
    return () => unsubscribe();
  }, []);

  const checkBackendHealth = useCallback(async () => {
    try {
      await api.checkHealth(apiUrl);
      setBackendReachable(true);
      return true;
    } catch {
      setBackendReachable(false);
      return false;
    }
  }, [apiUrl]);

  const refreshRates = useCallback(
    async (forceRefresh = false) => {
      if (inFlightRefreshRef.current && !forceRefresh) {
        return inFlightRefreshRef.current;
      }

      const task = (async () => {
        setRatesLoading(true);
        try {
          const data: CurrentRatesResponse = await api.getCurrentRates(apiUrl, forceRefresh);
          if (Array.isArray(data.rates) && data.rates.length > 0) {
            const saved = await storage.saveRatesCache(data);
            setRatesBundle(saved);
          }
          setBackendReachable(true);
        } catch {
          setBackendReachable(false);
          const cached = await storage.getRatesCache();
          if (cached?.data?.rates?.length) {
            setRatesBundle((prev) => prev ?? cached);
          }
        } finally {
          setRatesLoading(false);
          inFlightRefreshRef.current = null;
        }
      })();

      inFlightRefreshRef.current = task;
      return task;
    },
    [apiUrl]
  );

  useEffect(() => {
    if (isOnline) {
      refreshRates(false);
    }
  }, [isOnline, refreshRates]);

  const setApiUrl = async (url: string) => {
    const clean = url.trim().replace(/\/+$/, '');
    setApiUrlState(clean);
    await storage.setApiUrl(clean);
  };

  const clearRatesCache = async () => {
    await storage.clearRatesCache();
    setRatesBundle(null);
    if (isOnline) {
      await refreshRates(false);
    }
  };

  return (
    <NetworkContext.Provider
      value={{
        apiUrl,
        setApiUrl,
        isOnline,
        backendReachable,
        ratesBundle,
        ratesLoading,
        refreshRates,
        clearRatesCache,
        checkBackendHealth,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
}
