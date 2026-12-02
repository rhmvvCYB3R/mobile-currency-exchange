import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CurrencyBadge, getCurrencyDisplayName } from '../components/CurrencyBadge';
import { PendingRetryCard } from '../components/PendingRetryCard';
import { VirtualCard } from '../components/VirtualCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { ApiClientError } from '../services/api';
import { colors } from '../theme';
import { estimateTotalPortfolioPln, formatMoney } from '../utils/exchangeCalc';
import { useResponsive } from '../utils/responsive';

interface Props {
  onGoToExchange: (currencyCode?: string) => void;
  onGoToRates: () => void;
  onGoToInfo: () => void;
}

const PRESET_AMOUNTS = [100, 500, 1000, 5000];

export function WalletScreen({ onGoToExchange, onGoToRates, onGoToInfo }: Props) {
  const { t, errMsg } = useLanguage();
  const { isOnline, ratesBundle, refreshRates } = useNetwork();
  const { user, wallets, refreshAccountData, topUpSimulated } = useAuth();
  const { isDesktop } = useResponsive();

  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('1000');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const rates = ratesBundle?.data.rates ?? [];
  const totalPln = estimateTotalPortfolioPln(wallets, rates);
  const formattedTotal = formatMoney(totalPln, 2);
  const [wholePart, decimalPart] = formattedTotal.split('.');

  const plnWallet = wallets.find((w) => w.currencyCode === 'PLN');
  const foreignWallets = wallets.filter((w) => w.currencyCode !== 'PLN' && w.balance > 0);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshAccountData(), refreshRates(true)]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTopUp = async () => {
    setModalError(null);
    const parsed = Number(topUpAmount.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setModalError(t.exchange.invalidAmount);
      if (Platform.OS !== 'web') Alert.alert(t.common.error, t.exchange.invalidAmount);
      return;
    }
    if (!isOnline) {
      setModalError(t.exchange.offlineBlocked);
      if (Platform.OS !== 'web') Alert.alert(t.common.error, t.exchange.offlineBlocked);
      return;
    }

    setSubmitting(true);
    try {
      await topUpSimulated(parsed);
      setModalOpen(false);
      setSuccessNotice(t.wallet.topUpSuccess);
      if (Platform.OS !== 'web') Alert.alert(t.common.success, t.wallet.topUpSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? errMsg(err.code, err.message) : errMsg('UNKNOWN');
      setModalError(msg);
      if (Platform.OS !== 'web') Alert.alert(t.common.error, msg);
    } finally {
      setSubmitting(false);
    }
  };

  const balanceBlock = (
    <View style={[styles.balanceHeader, isDesktop && styles.balanceHeaderDesktop]}>
      <Text style={styles.balanceCaption}>{t.wallet.portfolioTitle}</Text>
      <View style={styles.balanceRow}>
        <Text style={styles.balanceWhole}>{wholePart}</Text>
        <Text style={styles.balanceDecimals}>.{decimalPart} PLN</Text>
      </View>
      <Text style={styles.simCaption}>{t.wallet.simulatedNotice}</Text>

      <View style={styles.quickActionsRow}>
        <TouchableOpacity
          style={styles.quickActionItem}
          onPress={() => {
            setModalError(null);
            setSuccessNotice(null);
            setModalOpen(true);
          }}
        >
          <View style={[styles.circleBtn, styles.circleBtnPrimary]}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.quickActionLabel}>{t.wallet.topUpButton}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.quickActionItem} onPress={() => onGoToExchange()}>
          <View style={styles.circleBtn}>
            <Ionicons name="swap-horizontal" size={20} color={colors.dark} />
          </View>
          <Text style={styles.quickActionLabel}>{t.wallet.quickExchange}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.quickActionItem} onPress={onGoToRates}>
          <View style={styles.circleBtn}>
            <Ionicons name="trending-up" size={20} color={colors.dark} />
          </View>
          <Text style={styles.quickActionLabel}>{t.wallet.ratesShortcut}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.quickActionItem} onPress={onGoToInfo}>
          <View style={styles.circleBtn}>
            <Ionicons name="information" size={20} color={colors.dark} />
          </View>
          <Text style={styles.quickActionLabel}>{t.wallet.infoShortcut}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const accountsBlock = (
    <>
      <Text style={styles.sectionTitle}>{t.wallet.myWallets}</Text>
      <View style={styles.groupedCard}>
        <View style={styles.accountRow}>
          <CurrencyBadge code="PLN" size={40} />
          <View style={styles.accountInfo}>
            <Text style={styles.accountCode}>PLN</Text>
            <Text style={styles.accountName}>
              {getCurrencyDisplayName('PLN')} · {t.common.simulatedShort}
            </Text>
          </View>
          <Text style={styles.accountBalance}>{formatMoney(plnWallet?.balance ?? 0, 2)} PLN</Text>
        </View>

        {foreignWallets.map((w) => (
          <TouchableOpacity
            key={w.currencyCode}
            style={[styles.accountRow, styles.rowBorder]}
            onPress={() => onGoToExchange(w.currencyCode)}
          >
            <CurrencyBadge code={w.currencyCode} size={40} />
            <View style={styles.accountInfo}>
              <Text style={styles.accountCode}>{w.currencyCode}</Text>
              <Text style={styles.accountName}>
                {getCurrencyDisplayName(w.currencyCode, w.currencyCode)}
              </Text>
            </View>
            <View style={styles.accountRight}>
              <Text style={styles.accountBalance}>
                {formatMoney(w.balance, 2)} {w.currencyCode}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        ))}

        {foreignWallets.length === 0 && (
          <View style={[styles.emptyRow, styles.rowBorder]}>
            <Text style={styles.emptyText}>{t.wallet.noForeignWallets}</Text>
          </View>
        )}
      </View>
    </>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isDesktop && styles.desktopContent]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={[styles.inner, isDesktop && styles.desktopInner]}>
        <PendingRetryCard />

        {successNotice && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
            <Text style={styles.successBannerText}>{successNotice}</Text>
          </View>
        )}

        {isDesktop ? (
          <View style={styles.desktopGrid}>
            <View style={styles.desktopLeft}>
              <View style={styles.desktopBalanceCard}>{balanceBlock}</View>
              {accountsBlock}
            </View>
            <View style={styles.desktopRight}>
              <Text style={styles.sectionTitle}>{t.wallet.cardTitle}</Text>
              <VirtualCard holderName={user?.fullName ?? 'Student User'} userId={user?.id} />
            </View>
          </View>
        ) : (
          <>
            {balanceBlock}
            <VirtualCard holderName={user?.fullName ?? 'Student User'} userId={user?.id} />
            {accountsBlock}
          </>
        )}
      </View>

      {/* Top-up Modal / Bottom Sheet */}
      <Modal
        visible={modalOpen}
        transparent
        animationType={isDesktop ? 'fade' : 'slide'}
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={[styles.backdrop, isDesktop && styles.backdropCentered]}>
          <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
            {!isDesktop && <View style={styles.sheetHandle} />}
            <Text style={styles.modalTitle}>{t.wallet.topUpModalTitle}</Text>
            <Text style={styles.modalSub}>{t.wallet.topUpModalSubtitle}</Text>

            <View style={styles.presetRow}>
              {PRESET_AMOUNTS.map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.presetChip,
                    topUpAmount === String(amt) && styles.presetChipActive,
                  ]}
                  onPress={() => {
                    setTopUpAmount(String(amt));
                    setModalError(null);
                  }}
                >
                  <Text
                    style={[
                      styles.presetText,
                      topUpAmount === String(amt) && styles.presetTextActive,
                    ]}
                  >
                    +{amt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>{t.wallet.topUpAmountLabel}</Text>
            <TextInput
              style={styles.input}
              value={topUpAmount}
              onChangeText={(v) => {
                setTopUpAmount(v);
                setModalError(null);
              }}
              keyboardType="decimal-pad"
              placeholder="1000.00"
            />

            {modalError && (
              <View style={styles.modalErrorBox}>
                <Text style={styles.modalErrorText}>{modalError}</Text>
              </View>
            )}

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
  content: { padding: 16, paddingBottom: 36 },
  desktopContent: { padding: 28, alignItems: 'center' },
  inner: { width: '100%' },
  desktopInner: { maxWidth: 1040 },
  desktopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  desktopLeft: {
    flex: 1.15,
  },
  desktopRight: {
    flex: 0.85,
    maxWidth: 420,
  },
  desktopBalanceCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
  },
  successBanner: {
    backgroundColor: colors.accentLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successBannerText: {
    color: '#065F46',
    fontWeight: '600',
    fontSize: 13,
    flex: 1,
  },
  balanceHeader: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 20,
  },
  balanceHeaderDesktop: {
    paddingTop: 4,
    paddingBottom: 6,
  },
  balanceCaption: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  balanceWhole: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.dark,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  balanceDecimals: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  simCaption: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 20,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 6,
  },
  quickActionItem: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  circleBtnPrimary: {
    backgroundColor: colors.primary,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.dark,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 10,
    marginLeft: 2,
  },
  groupedCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  accountInfo: {
    flex: 1,
    minWidth: 0,
  },
  accountCode: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  accountName: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountBalance: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
    fontVariant: ['tabular-nums'],
  },
  emptyRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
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
    maxWidth: 460,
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
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.dark,
  },
  modalSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  presetChipActive: {
    backgroundColor: colors.primaryLight,
  },
  presetText: {
    color: colors.dark,
    fontWeight: '700',
    fontSize: 12,
  },
  presetTextActive: {
    color: colors.primary,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark,
    marginBottom: 12,
    fontVariant: ['tabular-nums'],
  },
  modalErrorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  modalErrorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
  cancelText: {
    color: colors.dark,
    fontWeight: '700',
    fontSize: 14,
  },
  confirmBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
