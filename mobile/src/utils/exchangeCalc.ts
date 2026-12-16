import { ExchangeRateItem, Wallet } from '../types/api';

export function formatMoney(amount: number, decimals = 2): string {
  if (!Number.isFinite(amount)) {
    return (0).toFixed(decimals);
  }
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatRate(rate: number): string {
  if (!Number.isFinite(rate)) {
    return '0.0000';
  }
  return rate.toFixed(4);
}

export function formatDateTime(iso: string, lang: 'en' | 'pl'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function parseAmountInput(raw: string): number {
  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

export function estimatePlnTradeCost(
  action: 'BUY' | 'SELL',
  foreignAmount: number,
  rateItem?: ExchangeRateItem
): { appliedRate: number; plnAmount: number } {
  if (!rateItem) {
    return { appliedRate: 0, plnAmount: 0 };
  }
  const appliedRate = action === 'BUY' ? rateItem.askRate : rateItem.bidRate;
  if (!Number.isFinite(appliedRate) || appliedRate <= 0) {
    return { appliedRate: 0, plnAmount: 0 };
  }
  if (!Number.isFinite(foreignAmount) || foreignAmount <= 0) {
    return { appliedRate, plnAmount: 0 };
  }
  const plnAmount = Math.round(foreignAmount * appliedRate * 10000) / 10000;
  return { appliedRate, plnAmount };
}

export function estimateTotalPortfolioPln(wallets: Wallet[], rates: ExchangeRateItem[]): number {
  const rateMap = new Map(rates.map((r) => [r.currencyCode, r.midRate]));
  return wallets.reduce((sum, wallet) => {
    if (wallet.currencyCode === 'PLN') {
      return sum + wallet.balance;
    }
    const mid = rateMap.get(wallet.currencyCode) ?? 0;
    return sum + wallet.balance * mid;
  }, 0);
}
