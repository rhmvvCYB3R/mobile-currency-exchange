import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CurrencyBadge } from '../components/CurrencyBadge';
import { RateChart } from '../components/RateChart';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { api } from '../services/api';
import { colors } from '../theme';
import { ExchangeRateItem, HistoricalRatePoint } from '../types/api';
import { formatDateTime, formatRate } from '../utils/exchangeCalc';
import { useResponsive } from '../utils/responsive';

interface Props {
  onSelectForTrade: (currencyCode: string, action: 'BUY' | 'SELL') => void;
}

export function RatesScreen({ onSelectForTrade }: Props) {
  const { t, lang } = useLanguage();
  const { apiUrl, isOnline, ratesBundle, ratesLoading, refreshRates } = useNetwork();
  const { isDesktop } = useResponsive();

  const [query, setQuery] = useState('');
  const [selectedRate, setSelectedRate] = useState<ExchangeRateItem | null>(null);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [history, setHistory] = useState<HistoricalRatePoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const rates = ratesBundle?.data.rates ?? [];
  const filtered = rates.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.currencyCode.toLowerCase().includes(q) || r.currencyName.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (!selectedRate) return;
    let active = true;
    setHistoryLoading(true);
    setHistoryError(null);
    api
      .getRateHistory(apiUrl, selectedRate.currencyCode, days)
      .then((res) => {
        if (active) setHistory(res.history);
      })
      .catch(() => {
        if (active) {
          setHistory([]);
          setHistoryError(t.rates.historyUnavailableOffline);
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedRate, days, apiUrl, t.rates.historyUnavailableOffline]);

  const minHist = history.length ? Math.min(...history.map((h) => h.midRate)) : 0;
  const maxHist = history.length ? Math.max(...history.map((h) => h.midRate)) : 0;
  const pctChange =
    history.length >= 2
      ? ((history[history.length - 1].midRate - history[0].midRate) / history[0].midRate) * 100
      : 0;

  return (
    <View style={styles.container}>
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <View style={[styles.inner, isDesktop && styles.desktopInner]}>
        <Text style={styles.title}>{t.rates.title}</Text>
        {ratesBundle && (
          <Text style={styles.meta}>
            {isOnline ? t.common.lastUpdated : t.common.cachedAt}:{' '}
            {formatDateTime(ratesBundle.cachedAt, lang)} · {ratesBundle.data.source}
          </Text>
        )}
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={t.rates.searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
        />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.listContent, isDesktop && styles.desktopListContent]}
        refreshControl={
          <RefreshControl refreshing={ratesLoading} onRefresh={() => refreshRates(true)} />
        }
      >
        <View style={[styles.inner, isDesktop && styles.desktopInner]}>
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t.rates.noRatesYet}</Text>
          </View>
        ) : (
          <View style={styles.groupedCard}>
            {filtered.map((item, index) => (
              <TouchableOpacity
                key={item.currencyCode}
                style={[styles.rateRow, index > 0 && styles.rowBorder]}
                onPress={() => setSelectedRate(item)}
              >
                <CurrencyBadge code={item.currencyCode} size={38} />
                <View style={styles.rateLeft}>
                  <View style={styles.codeRow}>
                    <Text style={styles.code}>{item.currencyCode}</Text>
                    <Text style={styles.tableTag}>
                      {t.rates.tableTag} {item.tableType}
                    </Text>
                  </View>
                  <Text style={styles.currencyName} numberOfLines={1}>
                    {item.currencyName}
                  </Text>
                </View>

                <View style={styles.rateRight}>
                  <Text style={styles.midValue}>{formatRate(item.midRate)} PLN</Text>
                  <Text style={styles.bidAsk}>
                    {t.rates.bidSell} {formatRate(item.bidRate)} · {t.rates.askBuy}{' '}
                    {formatRate(item.askRate)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(selectedRate)}
        transparent
        animationType={isDesktop ? 'fade' : 'slide'}
        onRequestClose={() => setSelectedRate(null)}
      >
        <View style={[styles.backdrop, isDesktop && styles.backdropCentered]}>
          <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
            {!isDesktop && <View style={styles.sheetHandle} />}
            {selectedRate && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleWrap}>
                    <CurrencyBadge code={selectedRate.currencyCode} size={36} />
                    <View>
                      <Text style={styles.modalTitle}>
                        {selectedRate.currencyCode} / PLN
                      </Text>
                      <Text style={styles.modalSub}>{selectedRate.currencyName}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedRate(null)}>
                    <Text style={styles.closeText}>{t.common.close}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.dayRow}>
                  {([7, 30, 90] as const).map((d) => (
                    <TouchableOpacity
                      key={d}
                      style={[styles.dayBtn, days === d && styles.dayBtnActive]}
                      onPress={() => setDays(d)}
                    >
                      <Text style={[styles.dayText, days === d && styles.dayTextActive]}>
                        {d === 7 ? t.rates.days7 : d === 30 ? t.rates.days30 : t.rates.days90}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.chartTitle}>{t.rates.historyTitle}</Text>
                {historyLoading ? (
                  <ActivityIndicator style={{ marginVertical: 40 }} color={colors.primary} />
                ) : historyError ? (
                  <Text style={styles.histError}>{historyError}</Text>
                ) : (
                  <>
                    <RateChart points={history} />
                    <View style={styles.statsRow}>
                      <View style={styles.statBox}>
                        <Text style={styles.statLabel}>{t.rates.min}</Text>
                        <Text style={styles.statValue}>{formatRate(minHist)}</Text>
                      </View>
                      <View style={styles.statBox}>
                        <Text style={styles.statLabel}>{t.rates.max}</Text>
                        <Text style={styles.statValue}>{formatRate(maxHist)}</Text>
                      </View>
                      <View style={styles.statBox}>
                        <Text style={styles.statLabel}>{t.rates.change}</Text>
                        <Text
                          style={[
                            styles.statValue,
                            { color: pctChange >= 0 ? colors.accent : colors.danger },
                          ]}
                        >
                          {pctChange >= 0 ? '+' : ''}
                          {pctChange.toFixed(2)}%
                        </Text>
                      </View>
                    </View>
                  </>
                )}

                <View style={styles.tradeActions}>
                  <TouchableOpacity
                    style={[styles.tradeBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      const code = selectedRate.currencyCode;
                      setSelectedRate(null);
                      onSelectForTrade(code, 'BUY');
                    }}
                  >
                    <Text style={styles.tradeBtnText}>
                      {t.rates.buyThis} ({formatRate(selectedRate.askRate)})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.tradeBtn, { backgroundColor: colors.dark }]}
                    onPress={() => {
                      const code = selectedRate.currencyCode;
                      setSelectedRate(null);
                      onSelectForTrade(code, 'SELL');
                    }}
                  >
                    <Text style={styles.tradeBtnText}>
                      {t.rates.sellThis} ({formatRate(selectedRate.bidRate)})
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: colors.bg,
  },
  desktopHeader: {
    paddingHorizontal: 28,
    paddingTop: 28,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
  },
  desktopInner: {
    maxWidth: 920,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
  },
  meta: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.dark,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  desktopListContent: {
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  groupedCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
  },
  rateRow: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  rateLeft: {
    flex: 1,
    minWidth: 0,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  code: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  tableTag: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  currencyName: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  rateRight: {
    alignItems: 'flex-end',
  },
  midValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  bidAsk: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25,28,31,0.45)',
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  modalCardDesktop: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 24,
    padding: 24,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.dark,
  },
  modalSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  closeText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  dayRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: 999,
  },
  dayBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 999,
    alignItems: 'center',
  },
  dayBtnActive: {
    backgroundColor: colors.card,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  dayTextActive: {
    color: colors.dark,
    fontWeight: '700',
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 8,
  },
  histError: {
    color: colors.warningText,
    backgroundColor: colors.warningBg,
    padding: 12,
    borderRadius: 12,
    fontSize: 12,
    marginVertical: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.bg,
    paddingVertical: 9,
    borderRadius: 12,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  tradeActions: {
    flexDirection: 'row',
    gap: 10,
  },
  tradeBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
  tradeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
