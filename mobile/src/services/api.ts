import { Platform } from 'react-native';
import {
  ApiErrorPayload,
  AuthResponse,
  CurrentRatesResponse,
  RateHistoryResponse,
  TopUpResponse,
  TradeResponse,
  TransactionRecord,
  UserProfile,
  Wallet,
} from '../types/api';

export class ApiClientError extends Error {
  code: string;
  status: number;
  isConnectivityError: boolean;

  constructor(code: string, message: string, status = 0, isConnectivityError = false) {
    super(message);
    this.code = code;
    this.status = status;
    this.isConnectivityError = isConnectivityError;
  }
}

export function getDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/+$/, '');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const { hostname, port, origin } = window.location;
    if ((hostname !== 'localhost' && hostname !== '127.0.0.1') || (port !== '8081' && port !== '')) {
      return origin;
    }
  }
  if (typeof __DEV__ !== 'undefined' && !__DEV__) {
    return 'https://kiyu-exchanger.store';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080';
  }
  return 'http://localhost:8080';
}

const REQUEST_TIMEOUT_MS = 10000;

async function request<T>(
  baseUrl: string,
  path: string,
  options: {
    method?: 'GET' | 'POST';
    token?: string | null;
    idempotencyKey?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      const err = data as ApiErrorPayload | null;
      throw new ApiClientError(
        err?.code || 'UNKNOWN',
        err?.message || `HTTP ${response.status}`,
        response.status,
        false
      );
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError('NETWORK_TIMEOUT', 'Request timed out', 0, true);
    }
    throw new ApiClientError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Network error',
      0,
      true
    );
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  checkHealth(baseUrl: string) {
    return request<{ status: string; timestamp: string }>(baseUrl, '/api/health');
  },

  register(baseUrl: string, email: string, fullName: string, password: string) {
    return request<AuthResponse>(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { email, fullName, password },
    });
  },

  login(baseUrl: string, email: string, password: string) {
    return request<AuthResponse>(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },

  getProfile(baseUrl: string, token: string) {
    return request<UserProfile>(baseUrl, '/api/auth/me', { token });
  },

  getCurrentRates(baseUrl: string, refresh = false) {
    return request<CurrentRatesResponse>(
      baseUrl,
      `/api/rates/current?refresh=${refresh ? 'true' : 'false'}`
    );
  },

  getRateHistory(baseUrl: string, currencyCode: string, days: number) {
    return request<RateHistoryResponse>(
      baseUrl,
      `/api/rates/${encodeURIComponent(currencyCode)}/history?days=${days}`
    );
  },

  getWallets(baseUrl: string, token: string) {
    return request<Wallet[]>(baseUrl, '/api/wallets', { token });
  },

  topUpSimulated(baseUrl: string, token: string, amount: number, idempotencyKey: string) {
    return request<TopUpResponse>(baseUrl, '/api/wallets/top-up', {
      method: 'POST',
      token,
      idempotencyKey,
      body: { amount },
    });
  },

  buyCurrency(
    baseUrl: string,
    token: string,
    currencyCode: string,
    foreignAmount: number,
    idempotencyKey: string
  ) {
    return request<TradeResponse>(baseUrl, '/api/exchange/buy', {
      method: 'POST',
      token,
      idempotencyKey,
      body: { currencyCode, foreignAmount },
    });
  },

  sellCurrency(
    baseUrl: string,
    token: string,
    currencyCode: string,
    foreignAmount: number,
    idempotencyKey: string
  ) {
    return request<TradeResponse>(baseUrl, '/api/exchange/sell', {
      method: 'POST',
      token,
      idempotencyKey,
      body: { currencyCode, foreignAmount },
    });
  },

  getTransactions(baseUrl: string, token: string) {
    return request<TransactionRecord[]>(baseUrl, '/api/transactions', { token });
  },
};
