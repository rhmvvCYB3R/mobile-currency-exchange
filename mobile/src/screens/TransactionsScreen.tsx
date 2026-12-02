import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme';
import { TransactionRecord } from '../types/api';
import { formatDateTime, formatMoney, formatRate } from '../utils/exchangeCalc';
import { useResponsive } from '../utils/responsive';

export function TransactionsScreen() {
  const { t, lang } = useLanguage();
  const { transactions, refreshAccountData } = useAuth();
  const { isDesktop } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAccountData();
    } finally {
      setRefreshing(false);
    }
  };

  const titleForTx = (tx: TransactionRecord) => {
    if (tx.type === 'SIMULATED_TOP_UP') return t.transactions.typeTopUp;
    if (tx.type === 'BUY') return `${t.transactions.typeBuy} ${tx.targetCurrency}`;
    return `${t.transactions.typeSell} ${tx.sourceCurrency}`;
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isDesktop && styles.desktopContent]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={[styles.inner, isDesktop && styles.desktopInner]}>
      <Text style={styles.title}>{t.transactions.title}</Text>

      {transactions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t.transactions.empty}</Text>
        </View>
      ) : (
        <View style={styles.groupedCard}>
          {transactions.map((tx, idx) => {
            const isTopUp = tx.type === 'SIMULATED_TOP_UP';
            const isSell = tx.type === 'SELL';
            return (
              <View key={tx.id} style={[styles.row, idx > 0 && styles.rowBorder]}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isTopUp ? colors.accentLight : colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name={isTopUp ? 'add' : 'swap-horizontal'}
                    size={18}
                    color={isTopUp ? colors.accent : colors.primary}
                  />
                </View>

                <View style={styles.centerCol}>
                  <View style={styles.titleRow}>
                    <Text style={styles.txTitle}>{titleForTx(tx)}</Text>
                    {tx.simulated && (
                      <Text style={styles.simTag}>{t.common.simulatedShort}</Text>
                    )}
                  </View>
                  <Text style={styles.meta}>
                    {formatDateTime(tx.createdAt, lang)} · {t.transactions.rateUsed}{' '}
                    {formatRate(tx.exchangeRate)}
                  </Text>
                </View>

                <View style={styles.rightCol}>
                  {isTopUp ? (
                    <Text style={[styles.amountMain, { color: colors.accent }]}>
                      +{formatMoney(tx.targetAmount, 2)} {tx.targetCurrency}
                    </Text>
                  ) : isSell ? (
                    <>
                      <Text style={[styles.amountMain, { color: colors.accent }]}>
                        +{formatMoney(tx.targetAmount, 2)} {tx.targetCurrency}
                      </Text>
                      <Text style={styles.amountSub}>
                        -{formatMoney(tx.sourceAmount, 2)} {tx.sourceCurrency}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.amountMain}>
                        +{formatMoney(tx.targetAmount, 2)} {tx.targetCurrency}
                      </Text>
                      <Text style={styles.amountSub}>
                        -{formatMoney(tx.sourceAmount, 2)} {tx.sourceCurrency}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36 },
  desktopContent: { padding: 28, alignItems: 'center' },
  inner: { width: '100%' },
  desktopInner: { maxWidth: 820 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    marginBottom: 14,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  groupedCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCol: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
  },
  simTag: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  meta: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  amountMain: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  amountSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
});
