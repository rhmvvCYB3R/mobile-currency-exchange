import AsyncStorage from '@react-native-async-storage/async-storage';
import { LanguageCode } from '../i18n';
import {
  CurrentRatesResponse,
  PendingIdempotentAction,
  TransactionRecord,
  UserProfile,
  Wallet,
} from '../types/api';

const KEYS = {
  TOKEN: 'mce_auth_token',
  USER: 'mce_user_profile',
  LANGUAGE: 'mce_language',
  API_URL: 'mce_api_url',
  RATES_CACHE: 'mce_rates_cache',
  WALLETS_CACHE: 'mce_wallets_cache',
  TX_CACHE: 'mce_transactions_cache',
  PENDING_ACTION: 'mce_pending_idempotent_action',
};

export interface CachedRatesBundle {
  data: CurrentRatesResponse;
  cachedAt: string;
}

export const storage = {
  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.TOKEN);
  },

  async setAuth(token: string, user: UserProfile): Promise<void> {
    await AsyncStorage.multiSet([
      [KEYS.TOKEN, token],
      [KEYS.USER, JSON.stringify(user)],
    ]);
  },

  async getUser(): Promise<UserProfile | null> {
    const raw = await AsyncStorage.getItem(KEYS.USER);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  },

  async clearAuth(): Promise<void> {
    await AsyncStorage.multiRemove([
      KEYS.TOKEN,
      KEYS.USER,
      KEYS.WALLETS_CACHE,
      KEYS.TX_CACHE,
      KEYS.PENDING_ACTION,
    ]);
  },

  async getLanguage(): Promise<LanguageCode | null> {
    const lang = await AsyncStorage.getItem(KEYS.LANGUAGE);
    return lang === 'en' || lang === 'pl' ? lang : null;
  },

  async setLanguage(lang: LanguageCode): Promise<void> {
    await AsyncStorage.setItem(KEYS.LANGUAGE, lang);
  },

  async getApiUrl(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.API_URL);
  },

  async setApiUrl(url: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.API_URL, url.replace(/\/+$/, ''));
  },

  async saveRatesCache(data: CurrentRatesResponse): Promise<CachedRatesBundle> {
    const bundle: CachedRatesBundle = {
      data,
      cachedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.RATES_CACHE, JSON.stringify(bundle));
    return bundle;
  },

  async getRatesCache(): Promise<CachedRatesBundle | null> {
    const raw = await AsyncStorage.getItem(KEYS.RATES_CACHE);
    return raw ? (JSON.parse(raw) as CachedRatesBundle) : null;
  },

  async clearRatesCache(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.RATES_CACHE);
  },

  async saveWalletsCache(wallets: Wallet[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.WALLETS_CACHE, JSON.stringify(wallets));
  },

  async getWalletsCache(): Promise<Wallet[]> {
    const raw = await AsyncStorage.getItem(KEYS.WALLETS_CACHE);
    return raw ? (JSON.parse(raw) as Wallet[]) : [];
  },

  async saveTransactionsCache(txs: TransactionRecord[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.TX_CACHE, JSON.stringify(txs));
  },

  async getTransactionsCache(): Promise<TransactionRecord[]> {
    const raw = await AsyncStorage.getItem(KEYS.TX_CACHE);
    return raw ? (JSON.parse(raw) as TransactionRecord[]) : [];
  },

  async setPendingAction(action: PendingIdempotentAction | null): Promise<void> {
    if (!action) {
      await AsyncStorage.removeItem(KEYS.PENDING_ACTION);
    } else {
      await AsyncStorage.setItem(KEYS.PENDING_ACTION, JSON.stringify(action));
    }
  },

  async getPendingAction(): Promise<PendingIdempotentAction | null> {
    const raw = await AsyncStorage.getItem(KEYS.PENDING_ACTION);
    return raw ? (JSON.parse(raw) as PendingIdempotentAction) : null;
  },
};
