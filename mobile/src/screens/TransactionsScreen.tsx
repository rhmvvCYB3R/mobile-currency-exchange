import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme';
import { TransactionType } from '../types/api';
import { formatDateTime, formatMoney, formatRate } from '../utils/exchangeCalc';

export function TransactionsScreen() {
  const { t, lang } = useLanguage();
  const { transactions, refreshAccountData } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAccountData();
    } finally {
      setRefreshing(false);
    }
  };

  const labelForType = (type: TransactionType) => {
    switch (type) {
      case 'SIMULATED_TOP_UP':
        return t.transactions.typeTopUp;
      case 'BUY':
        return t.transactions.typeBuy;
      case 'SELL':
        return t.transactions.typeSell;
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.title}>{t.transactions.title}</Text>

      {transactions.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t.transactions.empty}</Text>
        </View>
      ) : (
        transactions.map((tx) => (
          <View key={tx.id} style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.typeText}>{labelForType(tx.type)}</Text>
              {tx.simulated && (
                <View style={styles.simPill}>
                  <Text style={styles.simPillText}>{t.common.simulatedShort}</Text>
                </View>
              )}
            </View>

            <View style={styles.amountRow}>
              {tx.type === 'SIMULATED_TOP_UP' ? (
                <Text style={[styles.amountMain, { color: colors.accent }]}>
                  +{formatMoney(tx.targetAmount, 2)} {tx.targetCurrency}
                </Text>
              ) : (
                <Text style={styles.amountMain}>
                  -{formatMoney(tx.sourceAmount, 2)} {tx.sourceCurrency} → +
                  {formatMoney(tx.targetAmount, 2)} {tx.targetCurrency}
                </Text>
              )}
            </View>

            <Text style={styles.meta}>
              {t.transactions.rateUsed}: {formatRate(tx.exchangeRate)}{' '}
              {tx.rateTable ? `(${tx.rateTable})` : ''} • {formatDateTime(tx.createdAt, lang)}
            </Text>

            {tx.idempotencyKey && (
              <Text style={styles.idemp} numberOfLines={1}>
                {t.transactions.idempotencyRef}: {tx.idempotencyKey}
              </Text>
            )}
          </View>
        ))
      )}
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
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  simPill: {
    backgroundColor: colors.simBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  simPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.simText,
  },
  amountRow: {
    marginBottom: 4,
  },
  amountMain: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  meta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  idemp: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 4,
  },
});
