import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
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
import { estimateTotalPortfolioPln, formatMoney } from '../utils/exchangeCalc';

interface Props {
  onGoToExchange: (currencyCode?: string) => void;
}

const PRESET_AMOUNTS = [100, 500, 1000, 5000];

export function WalletScreen({ onGoToExchange }: Props) {
  const { t, errMsg } = useLanguage();
  const { isOnline, ratesBundle, refreshRates } = useNetwork();
  const { wallets, refreshAccountData, topUpSimulated } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('1000');
  const [submitting, setSubmitting] = useState(false);

  const rates = ratesBundle?.data.rates ?? [];
  const totalPln = estimateTotalPortfolioPln(wallets, rates);
  const foreignWallets = wallets.filter((w) => w.currencyCode !== 'PLN' && w.balance > 0);
  const plnWallet = wallets.find((w) => w.currencyCode === 'PLN');

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshAccountData(), refreshRates(true)]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTopUp = async () => {
    const parsed = Number(topUpAmount.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert(t.common.error, t.exchange.invalidAmount);
      return;
    }
    if (!isOnline) {
      Alert.alert(t.common.error, t.exchange.offlineBlocked);
      return;
    }

    setSubmitting(true);
    try {
      await topUpSimulated(parsed);
      setModalOpen(false);
      Alert.alert(t.common.success, t.wallet.topUpSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? errMsg(err.code, err.message) : errMsg('UNKNOWN');
      Alert.alert(t.common.error, msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <PendingRetryCard />

      <View style={styles.heroCard}>
        <View style={styles.simBadge}>
          <Text style={styles.simBadgeText}>{t.common.simulatedBadge}</Text>
        </View>
        <Text style={styles.heroLabel}>{t.wallet.portfolioTitle}</Text>
        <Text style={styles.heroValue}>{formatMoney(totalPln, 2)} PLN</Text>
        <Text style={styles.heroNotice}>{t.wallet.simulatedNotice}</Text>

        <View style={styles.heroButtons}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => setModalOpen(true)}
          >
            <Text style={styles.primaryActionText}>+ {t.wallet.topUpButton}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={() => onGoToExchange()}
          >
            <Text style={styles.secondaryActionText}>{t.wallet.quickExchange}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>{t.wallet.myWallets}</Text>

      <View style={styles.walletCard}>
        <View>
          <Text style={styles.currencyCode}>PLN</Text>
          <Text style={styles.currencySub}>Polish Złoty ({t.common.simulatedShort})</Text>
        </View>
        <Text style={styles.balanceText}>{formatMoney(plnWallet?.balance ?? 0, 2)} PLN</Text>
      </View>

      {foreignWallets.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t.wallet.noForeignWallets}</Text>
        </View>
      ) : (
        foreignWallets.map((w) => (
          <TouchableOpacity
            key={w.currencyCode}
            style={styles.walletCard}
            onPress={() => onGoToExchange(w.currencyCode)}
          >
            <View>
              <Text style={styles.currencyCode}>{w.currencyCode}</Text>
              <Text style={styles.currencySub}>{t.wallet.quickExchange} →</Text>
            </View>
            <Text style={styles.balanceText}>
              {formatMoney(w.balance, 2)} {w.currencyCode}
            </Text>
          </TouchableOpacity>
        ))
      )}

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.simBadge}>
              <Text style={styles.simBadgeText}>{t.common.simulatedBadge}</Text>
            </View>
            <Text style={styles.modalTitle}>{t.wallet.topUpModalTitle}</Text>
            <Text style={styles.modalSub}>{t.wallet.topUpModalSubtitle}</Text>

            <View style={styles.presetRow}>
              {PRESET_AMOUNTS.map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={styles.presetChip}
                  onPress={() => setTopUpAmount(String(amt))}
                >
                  <Text style={styles.presetText}>+{amt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>{t.wallet.topUpAmountLabel}</Text>
            <TextInput
              style={styles.input}
              value={topUpAmount}
              onChangeText={setTopUpAmount}
              keyboardType="decimal-pad"
              placeholder="1000.00"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalOpen(false)}
                disabled={submitting}
              >
                <Text style={styles.cancelText}>{t.common.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleTopUp}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmText}>{t.wallet.topUpConfirm}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 18,
  },
  simBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.simBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 10,
  },
  simBadgeText: {
    color: colors.simText,
    fontSize: 10,
    fontWeight: '800',
  },
  heroLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 6,
  },
  heroNotice: {
    color: '#E2E8F0',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 14,
  },
  heroButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryActionBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryActionBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },
  walletCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currencyCode: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  currencySub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  balanceText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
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
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 14,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  presetChip: {
    flex: 1,
    backgroundColor: colors.primaryLight,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  presetText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 2,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
