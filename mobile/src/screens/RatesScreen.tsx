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
import { RateChart } from '../components/RateChart';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { api } from '../services/api';
import { colors } from '../theme';
import { ExchangeRateItem, HistoricalRatePoint } from '../types/api';
import { formatDateTime, formatRate } from '../utils/exchangeCalc';

interface Props {
  onSelectForTrade: (currencyCode: string, action: 'BUY' | 'SELL') => void;
}

export function RatesScreen({ onSelectForTrade }: Props) {
  const { t, lang } = useLanguage();
  const { apiUrl, isOnline, ratesBundle, ratesLoading, refreshRates } = useNetwork();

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
      <View style={styles.header}>
        <Text style={styles.title}>{t.rates.title}</Text>
        {ratesBundle && (
          <Text style={styles.meta}>
            {isOnline ? t.common.lastUpdated : t.common.cachedAt}:{' '}
            {formatDateTime(ratesBundle.cachedAt, lang)} • {ratesBundle.data.source}
          </Text>
        )}
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={t.rates.searchPlaceholder}
          autoCapitalize="none"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={ratesLoading} onRefresh={() => refreshRates(true)} />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t.rates.noRatesYet}</Text>
          </View>
        ) : (
          filtered.map((item) => (
            <TouchableOpacity
              key={item.currencyCode}
              style={styles.rateCard}
              onPress={() => setSelectedRate(item)}
            >
              <View style={styles.rateLeft}>
                <View style={styles.codeRow}>
                  <Text style={styles.code}>{item.currencyCode}</Text>
                  <View style={styles.tablePill}>
                    <Text style={styles.tablePillText}>
                      {t.rates.tableTag} {item.tableType}
                    </Text>
                  </View>
                </View>
                <Text style={styles.currencyName} numberOfLines={1}>
                  {item.currencyName}
                </Text>
                <Text style={styles.dateText}>
                  {t.rates.effectiveDate}: {item.effectiveDate}
                </Text>
              </View>

              <View style={styles.rateRight}>
                <Text style={styles.midValue}>{formatRate(item.midRate)} PLN</Text>
                <Text style={styles.bidAsk}>
                  {t.rates.bidSell}: {formatRate(item.bidRate)} | {t.rates.askBuy}:{' '}
                  {formatRate(item.askRate)}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal
        visible={Boolean(selectedRate)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedRate(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            {selectedRate && (
              <>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>
                      {selectedRate.currencyCode} / PLN
                    </Text>
                    <Text style={styles.modalSub}>{selectedRate.currencyName}</Text>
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
                    style={[styles.tradeBtn, { backgroundColor: colors.accent }]}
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
                    style={[styles.tradeBtn, { backgroundColor: colors.primary }]}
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
    backgroundColor: colors.card,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  meta: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  listContent: {
    padding: 14,
    paddingBottom: 32,
  },
  rateCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rateLeft: {
    flex: 1,
    marginRight: 10,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  code: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  tablePill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tablePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  currencyName: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  dateText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  rateRight: {
    alignItems: 'flex-end',
  },
  midValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  bidAsk: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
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
    backgroundColor: 'rgba(17,24,39,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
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
  },
  dayBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  dayBtnActive: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  dayTextActive: {
    color: '#FFFFFF',
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  histError: {
    color: colors.warningText,
    backgroundColor: colors.warningBg,
    padding: 12,
    borderRadius: 10,
    fontSize: 12,
    marginVertical: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.bg,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 8,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  tradeActions: {
    flexDirection: 'row',
    gap: 10,
  },
  tradeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  tradeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
