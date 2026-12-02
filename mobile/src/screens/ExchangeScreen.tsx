import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { PendingRetryCard } from '../components/PendingRetryCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { ApiClientError } from '../services/api';
import { colors } from '../theme';
import { estimatePlnTradeCost, formatMoney, formatRate } from '../utils/exchangeCalc';

interface Props {
  initialCurrency?: string;
  initialAction?: 'BUY' | 'SELL';
}

const POPULAR_CODES = ['EUR', 'USD', 'GBP', 'CHF', 'CZK', 'NOK'];

export function ExchangeScreen({ initialCurrency, initialAction }: Props) {
  const { t, errMsg } = useLanguage();
  const { isOnline, ratesBundle } = useNetwork();
  const { wallets, executeTrade } = useAuth();

  const [action, setAction] = useState<'BUY' | 'SELL'>(initialAction ?? 'BUY');
  const [selectedCurrency, setSelectedCurrency] = useState<string>(initialCurrency ?? 'EUR');
  const [amountInput, setAmountInput] = useState<string>('100');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialCurrency) setSelectedCurrency(initialCurrency);
  }, [initialCurrency]);

  useEffect(() => {
    if (initialAction) setAction(initialAction);
  }, [initialAction]);

  const rates = ratesBundle?.data.rates ?? [];
  const availableCodes = rates.length
    ? rates
        .filter((r) => POPULAR_CODES.includes(r.currencyCode) || r.currencyCode === selectedCurrency)
        .map((r) => r.currencyCode)
    : POPULAR_CODES;

  const rateItem = rates.find((r) => r.currencyCode === selectedCurrency);
  const parsedAmount = Number(amountInput.replace(',', '.'));
  const { appliedRate, plnAmount } = estimatePlnTradeCost(action, parsedAmount, rateItem);

  const plnBalance = wallets.find((w) => w.currencyCode === 'PLN')?.balance ?? 0;
  const foreignBalance = wallets.find((w) => w.currencyCode === selectedCurrency)?.balance ?? 0;

  const handleSubmit = async () => {
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert(t.common.error, t.exchange.invalidAmount);
      return;
    }
    if (!isOnline) {
      Alert.alert(t.common.error, t.exchange.offlineBlocked);
      return;
    }

    setSubmitting(true);
    try {
      await executeTrade(action, selectedCurrency, parsedAmount);
      Alert.alert(
        t.common.success,
        action === 'BUY' ? t.exchange.tradeSuccessBuy : t.exchange.tradeSuccessSell
      );
    } catch (err) {
      if (err instanceof ApiClientError && err.isConnectivityError) {
        Alert.alert(t.common.error, t.exchange.timeoutWarning);
      } else if (err instanceof ApiClientError) {
        Alert.alert(t.common.error, errMsg(err.code, err.message));
      } else {
        Alert.alert(t.common.error, errMsg('UNKNOWN'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <PendingRetryCard />

      <Text style={styles.title}>{t.exchange.title}</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, action === 'BUY' && styles.toggleBuyActive]}
          onPress={() => setAction('BUY')}
        >
          <Text style={[styles.toggleText, action === 'BUY' && styles.toggleTextActive]}>
            {t.exchange.buyAction}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, action === 'SELL' && styles.toggleSellActive]}
          onPress={() => setAction('SELL')}
        >
          <Text style={[styles.toggleText, action === 'SELL' && styles.toggleTextActive]}>
            {t.exchange.sellAction}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t.exchange.selectCurrency}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {availableCodes.map((code) => (
            <TouchableOpacity
              key={code}
              style={[styles.currencyChip, selectedCurrency === code && styles.currencyChipActive]}
              onPress={() => setSelectedCurrency(code)}
            >
              <Text
                style={[
                  styles.currencyChipText,
                  selectedCurrency === code && styles.currencyChipTextActive,
                ]}
              >
                {code}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.balanceRow}>
          <Text style={styles.balanceText}>
            {t.exchange.availablePln}: {formatMoney(plnBalance, 2)} PLN
          </Text>
          <Text style={styles.balanceText}>
            {t.exchange.availableForeign} {selectedCurrency}: {formatMoney(foreignBalance, 2)}
          </Text>
        </View>

        <Text style={styles.label}>
          {t.exchange.foreignAmountLabel} ({selectedCurrency})
        </Text>
        <TextInput
          style={styles.input}
          value={amountInput}
          onChangeText={setAmountInput}
          keyboardType="decimal-pad"
          placeholder="100.00"
        />

        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t.exchange.appliedRate}</Text>
            <Text style={styles.summaryValue}>
              1 {selectedCurrency} = {formatRate(appliedRate)} PLN
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t.exchange.estimatedTotalPln}</Text>
            <Text style={styles.summaryHighlight}>{formatMoney(plnAmount, 2)} PLN</Text>
          </View>
          <Text style={styles.authorityNote}>{t.exchange.serverAuthorityNote}</Text>
        </View>

        <View style={styles.idempBadge}>
          <Text style={styles.idempText}>✓ {t.exchange.idempotencyLabel}</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.submitBtn,
            action === 'BUY' ? { backgroundColor: colors.accent } : { backgroundColor: colors.primary },
            (!isOnline || submitting) && styles.disabledBtn,
          ]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {action === 'BUY' ? t.exchange.submitBuy : t.exchange.submitSell}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  toggleBuyActive: {
    backgroundColor: colors.accent,
  },
  toggleSellActive: {
    backgroundColor: colors.primary,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  chipScroll: {
    marginBottom: 12,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.bg,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currencyChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  currencyChipText: {
    fontWeight: '700',
    color: colors.text,
  },
  currencyChipTextActive: {
    color: '#FFFFFF',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 6,
  },
  balanceText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  summaryBox: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  summaryHighlight: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  authorityNote: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  idempBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 14,
  },
  idempText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
