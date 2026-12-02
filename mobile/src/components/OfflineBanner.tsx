import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { colors } from '../theme';

export function OfflineBanner() {
  const { t } = useLanguage();
  const { isOnline, backendReachable, ratesBundle, refreshRates } = useNetwork();

  if (!isOnline || !backendReachable) {
    return (
      <View style={styles.offlineContainer}>
        <Text style={styles.offlineText}>{t.common.offlineBanner}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refreshRates(true)}>
          <Text style={styles.retryBtnText}>{t.common.refresh}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (ratesBundle?.data.stale) {
    return (
      <View style={styles.staleContainer}>
        <Text style={styles.staleText}>{t.common.staleBanner}</Text>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  offlineContainer: {
    backgroundColor: colors.dangerLight,
    borderBottomWidth: 1,
    borderBottomColor: '#FCA5A5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  offlineText: {
    flex: 1,
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: '#991B1B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  staleContainer: {
    backgroundColor: colors.warningBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.warningBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  staleText: {
    color: colors.warningText,
    fontSize: 12,
    fontWeight: '600',
  },
});
