export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserProfile;
}

export interface Wallet {
  currencyCode: string;
  balance: number;
  updatedAt: string;
}

export interface ExchangeRateItem {
  currencyCode: string;
  currencyName: string;
  tableType: 'A' | 'C' | string;
  midRate: number;
  bidRate: number;
  askRate: number;
  effectiveDate: string;
}

export interface CurrentRatesResponse {
  baseCurrency: string;
  source: string;
  stale: boolean;
  fetchedAt: string;
  rates: ExchangeRateItem[];
}

export interface HistoricalRatePoint {
  effectiveDate: string;
  midRate: number;
  tableNo: string;
}

export interface RateHistoryResponse {
  currencyCode: string;
  currencyName: string;
  baseCurrency: string;
  daysRequested: number;
  source: string;
  history: HistoricalRatePoint[];
}

export type TransactionType = 'SIMULATED_TOP_UP' | 'BUY' | 'SELL';

export interface TransactionRecord {
  id: number;
  type: TransactionType;
  sourceCurrency: string;
  targetCurrency: string;
  sourceAmount: number;
  targetAmount: number;
  exchangeRate: number;
  rateTable?: string | null;
  rateEffectiveDate?: string | null;
  simulated: boolean;
  status: 'COMPLETED' | 'FAILED';
  idempotencyKey?: string | null;
  description?: string | null;
  createdAt: string;
}

export interface TopUpResponse {
  simulated: boolean;
  notice: string;
  transaction: TransactionRecord;
  wallets: Wallet[];
}

export interface TradeResponse {
  transaction: TransactionRecord;
  wallets: Wallet[];
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  status: number;
  timestamp: string;
  fieldErrors?: Record<string, string>;
}

export interface PendingIdempotentAction {
  idempotencyKey: string;
  kind: 'TOP_UP' | 'BUY' | 'SELL';
  currencyCode?: string;
  amount: number;
  createdAt: string;
}
