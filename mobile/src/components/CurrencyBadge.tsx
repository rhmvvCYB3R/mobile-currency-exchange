import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const CURRENCY_META: Record<string, { flag: string; bg: string; fg: string; name: string }> = {
  PLN: { flag: '🇵🇱', bg: '#FCE7EB', fg: '#B91C1C', name: 'Polish Złoty' },
  EUR: { flag: '🇪🇺', bg: '#E6EEFF', fg: '#1D4ED8', name: 'Euro' },
  USD: { flag: '🇺🇸', bg: '#E8F2FF', fg: '#1E40AF', name: 'US Dollar' },
  GBP: { flag: '🇬🇧', bg: '#EDE9FE', fg: '#4338CA', name: 'British Pound' },
  CHF: { flag: '🇨🇭', bg: '#FEE2E2', fg: '#B91C1C', name: 'Swiss Franc' },
  CZK: { flag: '🇨🇿', bg: '#E0F2FE', fg: '#0369A1', name: 'Czech Koruna' },
  NOK: { flag: '🇳🇴', bg: '#FFE4E6', fg: '#BE123C', name: 'Norwegian Krone' },
  SEK: { flag: '🇸🇪', bg: '#FEF9C3', fg: '#A16207', name: 'Swedish Krona' },
  DKK: { flag: '🇩🇰', bg: '#FEE2E2', fg: '#991B1B', name: 'Danish Krone' },
  JPY: { flag: '🇯🇵', bg: '#FCE7F3', fg: '#9D174D', name: 'Japanese Yen' },
  CAD: { flag: '🇨🇦', bg: '#FEE2E2', fg: '#B91C1C', name: 'Canadian Dollar' },
  AUD: { flag: '🇦🇺', bg: '#E0E7FF', fg: '#3730A3', name: 'Australian Dollar' },
};

interface Props {
  code: string;
  size?: number;
}

export function CurrencyBadge({ code, size = 38 }: Props) {
  const meta = CURRENCY_META[code.toUpperCase()];
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: meta?.bg ?? '#ECEEF2',
        },
      ]}
    >
      <Text style={[styles.flag, { fontSize: size * 0.52 }]}>
        {meta?.flag ?? code.slice(0, 2)}
      </Text>
    </View>
  );
}

export function getCurrencyDisplayName(code: string, fallback?: string): string {
  return CURRENCY_META[code.toUpperCase()]?.name ?? fallback ?? code;
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flag: {
    fontWeight: '700',
  },
});
