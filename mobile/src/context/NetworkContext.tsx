import NetInfo from '@react-native-community/netinfo';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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

  useEffect(() => {
    storage.getApiUrl().then((saved) => {
      if (saved) setApiUrlState(saved);
    });
    storage.getRatesCache().then((cached) => {
      if (cached) setRatesBundle(cached);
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
      setRatesLoading(true);
      try {
        const data: CurrentRatesResponse = await api.getCurrentRates(apiUrl, forceRefresh);
        const saved = await storage.saveRatesCache(data);
        setRatesBundle(saved);
        setBackendReachable(true);
      } catch {
        setBackendReachable(false);
        const cached = await storage.getRatesCache();
        if (cached) {
          setRatesBundle(cached);
        }
      } finally {
        setRatesLoading(false);
      }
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
