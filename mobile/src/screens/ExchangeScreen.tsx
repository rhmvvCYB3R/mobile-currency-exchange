import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CurrencyBadge } from '../components/CurrencyBadge';
import { PendingRetryCard } from '../components/PendingRetryCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { ApiClientError } from '../services/api';
import { colors } from '../theme';
import {
  estimatePlnTradeCost,
  formatMoney,
  formatRate,
  parseAmountInput,
} from '../utils/exchangeCalc';
import { useResponsive } from '../utils/responsive';

interface Props {
  initialCurrency?: string;
  initialAction?: 'BUY' | 'SELL';
}

const POPULAR_CODES = ['EUR', 'USD', 'GBP', 'CHF', 'CZK', 'NOK'];

export function ExchangeScreen({ initialCurrency, initialAction }: Props) {
  const { t, errMsg } = useLanguage();
  const { isOnline, ratesBundle, ratesLoading, refreshRates } = useNetwork();
  const { wallets, executeTrade } = useAuth();
  const { isDesktop } = useResponsive();

  const [action, setAction] = useState<'BUY' | 'SELL'>(initialAction ?? 'BUY');
  const [selectedCurrency, setSelectedCurrency] = useState<string>(initialCurrency ?? 'EUR');
  const [amountInput, setAmountInput] = useState<string>('100');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const autoFetchAttemptedRef = useRef(false);

  useEffect(() => {
    if (initialCurrency) setSelectedCurrency(initialCurrency);
  }, [initialCurrency]);

  useEffect(() => {
    if (initialAction) setAction(initialAction);
  }, [initialAction]);

  const rates = ratesBundle?.data.rates ?? [];

  useEffect(() => {
    if (rates.length === 0 && isOnline && !ratesLoading && !autoFetchAttemptedRef.current) {
      autoFetchAttemptedRef.current = true;
      refreshRates(false);
    }
    if (rates.length > 0) {
      autoFetchAttemptedRef.current = false;
    }
  }, [rates.length, isOnline, ratesLoading, refreshRates]);

  const availableCodes = Array.from(
    new Set([
      ...(rates.length
        ? POPULAR_CODES.filter((code) => rates.some((r) => r.currencyCode === code))
        : POPULAR_CODES),
      selectedCurrency,
    ])
  );

  const rateItem = rates.find((r) => r.currencyCode === selectedCurrency);
  const parsedAmount = parseAmountInput(amountInput);
  const { appliedRate, plnAmount } = estimatePlnTradeCost(action, parsedAmount, rateItem);
  const hasValidRate = Boolean(rateItem && appliedRate > 0);

  const plnBalance = Number(wallets.find((w) => w.currencyCode === 'PLN')?.balance ?? 0);
  const foreignBalance = Number(
    wallets.find((w) => w.currencyCode === selectedCurrency)?.balance ?? 0
  );

  const isBuy = action === 'BUY';
  const hasPositiveAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const insufficientBalance = isBuy
    ? hasValidRate && hasPositiveAmount && plnAmount > plnBalance + 0.0001
    : hasPositiveAmount && parsedAmount > foreignBalance + 0.0001;

  const showAlertIfNative = (title: string, message: string) => {
    if (Platform.OS !== 'web') {
      Alert.alert(title, message);
    }
  };

  const handleFillMax = () => {
    setFeedback(null);
    if (isBuy) {
      if (!hasValidRate || plnBalance <= 0) return;
      const maxForeign = Math.floor((plnBalance / appliedRate) * 100) / 100;
      setAmountInput(maxForeign > 0 ? String(maxForeign) : '0');
    } else {
      if (foreignBalance <= 0) return;
      const trimmed = Number(foreignBalance.toFixed(4));
      setAmountInput(String(trimmed));
    }
  };

  const handleSubmit = async () => {
    setFeedback(null);

    if (!hasPositiveAmount) {
      setFeedback({ type: 'error', text: t.exchange.invalidAmount });
      showAlertIfNative(t.common.error, t.exchange.invalidAmount);
      return;
    }
    if (!isOnline) {
      setFeedback({ type: 'error', text: t.exchange.offlineBlocked });
      showAlertIfNative(t.common.error, t.exchange.offlineBlocked);
      return;
    }
    if (!hasValidRate) {
      setFeedback({ type: 'error', text: t.exchange.ratesMissing });
      refreshRates(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await executeTrade(action, selectedCurrency, parsedAmount);
      const serverForeign = isBuy ? res.transaction.targetAmount : res.transaction.sourceAmount;
      const serverPln = isBuy ? res.transaction.sourceAmount : res.transaction.targetAmount;
      const baseSuccess =
        action === 'BUY' ? t.exchange.tradeSuccessBuy : t.exchange.tradeSuccessSell;
      const summary = `${baseSuccess} · ${formatMoney(Number(serverForeign), 2)} ${selectedCurrency} ↔ ${formatMoney(Number(serverPln), 2)} PLN`;
      setFeedback({ type: 'success', text: summary });
      showAlertIfNative(t.common.success, summary);
    } catch (err) {
      let msg = errMsg('UNKNOWN');
      if (err instanceof ApiClientError && err.isConnectivityError) {
        msg = t.exchange.timeoutWarning;
      } else if (err instanceof ApiClientError) {
        msg = errMsg(err.code, err.message);
      }
      setFeedback({ type: 'error', text: msg });
      showAlertIfNative(t.common.error, msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isDesktop && styles.desktopContent]}
    >
      <View style={[styles.inner, isDesktop && styles.desktopInner]}>
      <PendingRetryCard />

      <View style={styles.headerRow}>
        <Text style={styles.title}>{t.exchange.title}</Text>
        <View style={styles.ratePill}>
          <Ionicons name="trending-up" size={13} color={colors.primary} />
          <Text style={styles.ratePillText}>
            1 {selectedCurrency} = {hasValidRate ? formatRate(appliedRate) : '—'} PLN
          </Text>
        </View>
      </View>

      {!hasValidRate && (
        <TouchableOpacity
          style={styles.rateNoticeBox}
          onPress={() => refreshRates(true)}
          disabled={ratesLoading}
        >
          {ratesLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="refresh-circle" size={18} color={colors.primary} />
          )}
          <Text style={styles.rateNoticeText}>
            {ratesLoading ? t.exchange.ratesLoading : t.exchange.ratesMissing}
          </Text>
        </TouchableOpacity>
      )}

      {/* Revolut-style Buy / Sell segmented control */}
      <View style={styles.segmented}>
        <TouchableOpacity
          style={[styles.segBtn, isBuy && styles.segBtnActive]}
          onPress={() => {
            setAction('BUY');
            setFeedback(null);
          }}
        >
          <Text style={[styles.segText, isBuy && styles.segTextActive]}>
            {t.exchange.buyAction} {selectedCurrency}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, !isBuy && styles.segBtnActive]}
          onPress={() => {
            setAction('SELL');
            setFeedback(null);
          }}
        >
          <Text style={[styles.segText, !isBuy && styles.segTextActive]}>
            {t.exchange.sellAction} {selectedCurrency}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Currency Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {availableCodes.map((code) => {
          const active = selectedCurrency === code;
          return (
            <TouchableOpacity
              key={code}
              style={[styles.currencyChip, active && styles.currencyChipActive]}
              onPress={() => {
                setSelectedCurrency(code);
                setFeedback(null);
              }}
            >
              <CurrencyBadge code={code} size={22} />
              <Text style={[styles.currencyChipText, active && styles.currencyChipTextActive]}>
                {code}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Dual Revolut Converter Stack */}
      <View style={styles.converterStack}>
        {/* Top Box: What you pay */}
        <View style={styles.converterBox}>
          <View style={styles.boxLeft}>
            <Text style={styles.boxRole}>{t.exchange.youPay}</Text>
            <View style={styles.pairTag}>
              <CurrencyBadge code={isBuy ? 'PLN' : selectedCurrency} size={28} />
              <Text style={styles.pairCode}>{isBuy ? 'PLN' : selectedCurrency}</Text>
            </View>
            <View style={styles.balanceMetaRow}>
              <Text style={styles.boxBalance}>
                {isBuy
                  ? `${t.exchange.availablePln}: ${formatMoney(plnBalance, 2)} PLN`
                  : `${t.exchange.availableForeign}: ${formatMoney(foreignBalance, 2)} ${selectedCurrency}`}
              </Text>
              {(isBuy ? hasValidRate && plnBalance > 0 : foreignBalance > 0) && (
                <TouchableOpacity style={styles.maxPill} onPress={handleFillMax}>
                  <Text style={styles.maxPillText}>{t.exchange.maxBtn}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.boxRight}>
            {isBuy ? (
              <View style={styles.calculatedWrap}>
                <Text style={styles.calculatedAmount}>
                  {hasValidRate ? formatMoney(plnAmount, 2) : '—'}
                </Text>
                <Text style={styles.calculatedCurrencyHint}>PLN</Text>
              </View>
            ) : (
              <TextInput
                style={styles.amountInput}
                value={amountInput}
                onChangeText={(val) => {
                  setAmountInput(val);
                  setFeedback(null);
                }}
                keyboardType="decimal-pad"
                placeholder="100"
                textAlign="right"
              />
            )}
          </View>
        </View>

        {/* Swap Button */}
        <View style={styles.swapWrapper}>
          <TouchableOpacity
            style={styles.swapCircle}
            onPress={() => {
              setAction(isBuy ? 'SELL' : 'BUY');
              setFeedback(null);
            }}
          >
            <Ionicons name="swap-vertical" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Bottom Box: What you receive */}
        <View style={styles.converterBox}>
          <View style={styles.boxLeft}>
            <Text style={styles.boxRole}>{t.exchange.youReceive}</Text>
            <View style={styles.pairTag}>
              <CurrencyBadge code={isBuy ? selectedCurrency : 'PLN'} size={28} />
              <Text style={styles.pairCode}>{isBuy ? selectedCurrency : 'PLN'}</Text>
            </View>
            <Text style={styles.boxBalance}>
              {isBuy
                ? `${t.exchange.availableForeign}: ${formatMoney(foreignBalance, 2)} ${selectedCurrency}`
                : `${t.exchange.availablePln}: ${formatMoney(plnBalance, 2)} PLN`}
            </Text>
          </View>

          <View style={styles.boxRight}>
            {isBuy ? (
              <TextInput
                style={styles.amountInput}
                value={amountInput}
                onChangeText={(val) => {
                  setAmountInput(val);
                  setFeedback(null);
                }}
                keyboardType="decimal-pad"
                placeholder="100"
                textAlign="right"
              />
            ) : (
              <Text style={[styles.calculatedAmount, { color: colors.accent }]}>
                {hasValidRate ? `+${formatMoney(plnAmount, 2)}` : '—'}
              </Text>
            )}
          </View>
        </View>
      </View>

      <View style={styles.metaCard}>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>{t.exchange.appliedRate}</Text>
          <Text style={styles.metaValue}>
            1 {selectedCurrency} = {hasValidRate ? formatRate(appliedRate) : '—'} PLN
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>{t.exchange.estimatedTotalPln}</Text>
          <Text style={styles.metaValue}>
            {hasValidRate ? `${formatMoney(plnAmount, 2)} PLN` : '— PLN'}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaNote}>{t.exchange.serverAuthorityNote}</Text>
        </View>
        <View style={styles.idempRow}>
          <Ionicons name="shield-checkmark" size={14} color={colors.accent} />
          <Text style={styles.idempText}>{t.exchange.idempotencyLabel}</Text>
        </View>
      </View>

      {insufficientBalance && !feedback && (
        <View style={styles.warnBox}>
          <Ionicons name="warning-outline" size={17} color={colors.warningText} />
          <Text style={styles.warnText}>
            {isBuy ? t.exchange.insufficientPlnPreview : t.exchange.insufficientForeignPreview}
          </Text>
        </View>
      )}

      {feedback && (
        <View
          style={[
            styles.feedbackBox,
            feedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
          ]}
        >
          <Ionicons
            name={feedback.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
            size={18}
            color={feedback.type === 'success' ? colors.accent : colors.danger}
          />
          <Text
            style={[
              styles.feedbackText,
              feedback.type === 'success' ? styles.feedbackSuccessText : styles.feedbackErrorText,
            ]}
          >
            {feedback.text}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.submitBtn,
          (!isOnline || submitting || !hasValidRate) && styles.disabledBtn,
        ]}
        onPress={handleSubmit}
        disabled={submitting || !hasValidRate}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.submitText}>
            {isBuy
              ? `${t.exchange.submitBuy} ${selectedCurrency}`
              : `${t.exchange.submitSell} ${selectedCurrency}`}
          </Text>
        )}
      </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36 },
  desktopContent: { padding: 28, alignItems: 'center' },
  inner: { width: '100%' },
  desktopInner: { maxWidth: 680 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 14,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
  },
  ratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ratePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    marginBottom: 14,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segTextActive: {
    color: colors.dark,
    fontWeight: '700',
  },
  chipScroll: {
    marginBottom: 14,
  },
  currencyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.card,
    marginRight: 8,
  },
  currencyChipActive: {
    backgroundColor: colors.dark,
  },
  currencyChipText: {
    fontWeight: '700',
    fontSize: 13,
    color: colors.dark,
  },
  currencyChipTextActive: {
    color: '#FFFFFF',
  },
  converterStack: {
    gap: 6,
    marginBottom: 14,
    position: 'relative',
  },
  converterBox: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  boxLeft: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  boxRole: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  pairTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 2,
  },
  pairCode: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
  },
  balanceMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  boxBalance: {
    fontSize: 11,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  maxPill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  maxPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  rateNoticeBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rateNoticeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    flex: 1,
  },
  warnBox: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  warnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.warningText,
    flex: 1,
  },
  boxRight: {
    minWidth: 100,
    maxWidth: '48%',
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  amountInput: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 21,
    fontWeight: '800',
    color: colors.dark,
    minWidth: 96,
    maxWidth: 145,
    fontVariant: ['tabular-nums'],
  },
  calculatedAmount: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  calculatedWrap: {
    alignItems: 'flex-end',
    backgroundColor: colors.bg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  calculatedCurrencyHint: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: 1,
  },
  swapWrapper: {
    alignItems: 'center',
    marginVertical: -16,
    zIndex: 2,
  },
  swapCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  metaCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  metaNote: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  idempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  idempText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accent,
  },
  feedbackBox: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackSuccess: {
    backgroundColor: colors.accentLight,
  },
  feedbackError: {
    backgroundColor: colors.dangerLight,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  feedbackSuccessText: {
    color: '#065F46',
  },
  feedbackErrorText: {
    color: colors.danger,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 999,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
