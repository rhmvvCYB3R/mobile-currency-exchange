import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, ApiClientError } from '../services/api';
import { storage } from '../services/storage';
import {
  PendingIdempotentAction,
  TradeResponse,
  TransactionRecord,
  UserProfile,
  Wallet,
} from '../types/api';
import { generateIdempotencyKey } from '../utils/uuid';
import { useNetwork } from './NetworkContext';

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  bootstrapping: boolean;
  wallets: Wallet[];
  transactions: TransactionRecord[];
  pendingAction: PendingIdempotentAction | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, fullName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccountData: () => Promise<void>;
  topUpSimulated: (amount: number, existingKey?: string) => Promise<string>;
  executeTrade: (
    kind: 'BUY' | 'SELL',
    currencyCode: string,
    foreignAmount: number,
    existingKey?: string
  ) => Promise<TradeResponse>;
  retryPendingAction: () => Promise<void>;
  dismissPendingAction: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { apiUrl, isOnline, ratesBundle, refreshRates } = useNetwork();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bootstrapping, setBootstrapping] = useState<boolean>(true);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [pendingAction, setPendingAction] = useState<PendingIdempotentAction | null>(null);
  const skipNextAutoRefreshTokenRef = useRef<string | null>(null);

  const refreshAccountData = useCallback(
    async (overrideToken?: string) => {
      const activeToken = overrideToken ?? token;
      if (!activeToken) return;
      try {
        const [w, txs] = await Promise.all([
          api.getWallets(apiUrl, activeToken),
          api.getTransactions(apiUrl, activeToken),
        ]);
        setWallets(w);
        setTransactions(txs);
        await Promise.all([
          storage.saveWalletsCache(w),
          storage.saveTransactionsCache(txs),
        ]);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          await storage.clearAuth();
          setToken(null);
          setUser(null);
        }
      }
    },
    [apiUrl, token]
  );

  useEffect(() => {
    (async () => {
      try {
        const [savedToken, savedUser, cachedWallets, cachedTxs, savedPending] = await Promise.all([
          storage.getToken(),
          storage.getUser(),
          storage.getWalletsCache(),
          storage.getTransactionsCache(),
          storage.getPendingAction(),
        ]);
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(savedUser);
          setWallets(cachedWallets);
          setTransactions(cachedTxs);
          setPendingAction(savedPending);
        }
      } finally {
        setBootstrapping(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (token && isOnline) {
      if (skipNextAutoRefreshTokenRef.current === token) {
        skipNextAutoRefreshTokenRef.current = null;
        return;
      }
      refreshAccountData(token);
      if (!ratesBundle?.data?.rates?.length) {
        refreshRates(false);
      }
    }
  }, [token, isOnline, refreshAccountData, ratesBundle, refreshRates]);

  const login = async (email: string, password: string) => {
    const res = await api.login(apiUrl, email, password);
    await storage.setAuth(res.token, res.user);
    skipNextAutoRefreshTokenRef.current = res.token;
    setToken(res.token);
    setUser(res.user);
    await Promise.all([
      refreshAccountData(res.token),
      ratesBundle?.data?.rates?.length ? Promise.resolve() : refreshRates(false),
    ]);
  };

  const register = async (email: string, fullName: string, password: string) => {
    const res = await api.register(apiUrl, email, fullName, password);
    await storage.setAuth(res.token, res.user);
    skipNextAutoRefreshTokenRef.current = res.token;
    setToken(res.token);
    setUser(res.user);
    await Promise.all([
      refreshAccountData(res.token),
      ratesBundle?.data?.rates?.length ? Promise.resolve() : refreshRates(false),
    ]);
  };

  const logout = async () => {
    await storage.clearAuth();
    setToken(null);
    setUser(null);
    setWallets([]);
    setTransactions([]);
    setPendingAction(null);
  };

  const topUpSimulated = async (amount: number, existingKey?: string): Promise<string> => {
    if (!token) throw new ApiClientError('UNAUTHORIZED', 'Not authenticated', 401);
    const idempotencyKey = existingKey ?? generateIdempotencyKey();
    const pending: PendingIdempotentAction = {
      idempotencyKey,
      kind: 'TOP_UP',
      amount,
      createdAt: new Date().toISOString(),
    };
    setPendingAction(pending);
    await storage.setPendingAction(pending);

    try {
      const res = await api.topUpSimulated(apiUrl, token, amount, idempotencyKey);
      setWallets(res.wallets);
      await storage.saveWalletsCache(res.wallets);
      const txs = await api.getTransactions(apiUrl, token);
      setTransactions(txs);
      await storage.saveTransactionsCache(txs);
      setPendingAction(null);
      await storage.setPendingAction(null);
      return res.notice;
    } catch (err) {
      // Only clear pending action if server definitively rejected the request (4xx validation error)
      if (err instanceof ApiClientError && !err.isConnectivityError && err.status >= 400 && err.status < 500) {
        setPendingAction(null);
        await storage.setPendingAction(null);
      }
      throw err;
    }
  };

  const executeTrade = async (
    kind: 'BUY' | 'SELL',
    currencyCode: string,
    foreignAmount: number,
    existingKey?: string
  ): Promise<TradeResponse> => {
    if (!token) throw new ApiClientError('UNAUTHORIZED', 'Not authenticated', 401);
    const idempotencyKey = existingKey ?? generateIdempotencyKey();
    const pending: PendingIdempotentAction = {
      idempotencyKey,
      kind,
      currencyCode,
      amount: foreignAmount,
      createdAt: new Date().toISOString(),
    };
    setPendingAction(pending);
    await storage.setPendingAction(pending);

    try {
      const res =
        kind === 'BUY'
          ? await api.buyCurrency(apiUrl, token, currencyCode, foreignAmount, idempotencyKey)
          : await api.sellCurrency(apiUrl, token, currencyCode, foreignAmount, idempotencyKey);
      setWallets(res.wallets);
      await storage.saveWalletsCache(res.wallets);
      const txs = await api.getTransactions(apiUrl, token);
      setTransactions(txs);
      await storage.saveTransactionsCache(txs);
      setPendingAction(null);
      await storage.setPendingAction(null);
      return res;
    } catch (err) {
      if (err instanceof ApiClientError && !err.isConnectivityError && err.status >= 400 && err.status < 500) {
        setPendingAction(null);
        await storage.setPendingAction(null);
      }
      throw err;
    }
  };

  const retryPendingAction = async () => {
    if (!pendingAction) return;
    if (pendingAction.kind === 'TOP_UP') {
      await topUpSimulated(pendingAction.amount, pendingAction.idempotencyKey);
    } else if (pendingAction.currencyCode) {
      await executeTrade(
        pendingAction.kind,
        pendingAction.currencyCode,
        pendingAction.amount,
        pendingAction.idempotencyKey
      );
    }
  };

  const dismissPendingAction = async () => {
    setPendingAction(null);
    await storage.setPendingAction(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        bootstrapping,
        wallets,
        transactions,
        pendingAction,
        login,
        register,
        logout,
        refreshAccountData: () => refreshAccountData(),
        topUpSimulated,
        executeTrade,
        retryPendingAction,
        dismissPendingAction,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
