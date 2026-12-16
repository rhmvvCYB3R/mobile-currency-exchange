import { translateError, translations } from '../i18n';
import { estimatePlnTradeCost, estimateTotalPortfolioPln, parseAmountInput } from '../utils/exchangeCalc';
import { generateIdempotencyKey } from '../utils/uuid';
import { ExchangeRateItem, Wallet } from '../types/api';

describe('Localization (EN & PL)', () => {
  it('provides matching top-level and nested keys for English and Polish', () => {
    const enSections = Object.keys(translations.en).sort();
    const plSections = Object.keys(translations.pl).sort();
    expect(plSections).toEqual(enSections);

    for (const section of enSections as Array<keyof typeof translations.en>) {
      const enKeys = Object.keys(translations.en[section]).sort();
      const plKeys = Object.keys(translations.pl[section]).sort();
      expect(plKeys).toEqual(enKeys);
    }
  });

  it('translates backend error codes in both English and Polish', () => {
    expect(translateError('en', 'INSUFFICIENT_PLN_BALANCE')).toContain('Not enough PLN balance');
    expect(translateError('pl', 'INSUFFICIENT_PLN_BALANCE')).toContain('Niewystarczające saldo PLN');
    expect(translateError('pl', 'NON_EXISTENT_CODE', 'Custom fallback')).toBe('Custom fallback');
  });
});

describe('Exchange calculations and idempotency keys', () => {
  const eurRate: ExchangeRateItem = {
    currencyCode: 'EUR',
    currencyName: 'euro',
    tableType: 'C',
    midRate: 4.3,
    bidRate: 4.25,
    askRate: 4.35,
    effectiveDate: '2026-12-01',
  };

  it('estimates BUY at askRate and SELL at bidRate', () => {
    expect(estimatePlnTradeCost('BUY', 100, eurRate)).toEqual({
      appliedRate: 4.35,
      plnAmount: 435,
    });
    expect(estimatePlnTradeCost('SELL', 100, eurRate)).toEqual({
      appliedRate: 4.25,
      plnAmount: 425,
    });
    expect(estimatePlnTradeCost('SELL', 0, eurRate)).toEqual({
      appliedRate: 4.25,
      plnAmount: 0,
    });
    expect(estimatePlnTradeCost('SELL', 100, undefined)).toEqual({
      appliedRate: 0,
      plnAmount: 0,
    });
  });

  it('parses localized decimal amounts cleanly', () => {
    expect(parseAmountInput('100,50')).toBeCloseTo(100.5, 4);
    expect(parseAmountInput(' 1 250.25 ')).toBeCloseTo(1250.25, 4);
    expect(Number.isNaN(parseAmountInput(''))).toBe(true);
  });

  it('calculates total portfolio value in PLN using mid rates', () => {
    const wallets: Wallet[] = [
      { currencyCode: 'PLN', balance: 500, updatedAt: '2026-12-01T10:00:00Z' },
      { currencyCode: 'EUR', balance: 100, updatedAt: '2026-12-01T10:00:00Z' },
    ];
    expect(estimateTotalPortfolioPln(wallets, [eurRate])).toBeCloseTo(930, 4);
  });

  it('generates distinct RFC4122-shaped idempotency keys', () => {
    const k1 = generateIdempotencyKey();
    const k2 = generateIdempotencyKey();
    expect(k1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(k1).not.toBe(k2);
  });
});
