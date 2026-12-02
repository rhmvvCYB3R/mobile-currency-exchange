import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ServerConfigModal } from '../components/ServerConfigModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { colors } from '../theme';
import { formatDateTime } from '../utils/exchangeCalc';

export function SettingsScreen() {
  const { t, lang } = useLanguage();
  const { user, logout } = useAuth();
  const { apiUrl, isOnline, backendReachable, ratesBundle, clearRatesCache } = useNetwork();
  const [serverModalOpen, setServerModalOpen] = useState(false);

  const handleClearCache = async () => {
    await clearRatesCache();
    Alert.alert(t.common.success, t.settings.cacheCleared);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{t.settings.title}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t.settings.profile}</Text>
        <Text style={styles.userName}>{user?.fullName}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionLabel}>{t.common.language}</Text>
          <LanguageSwitch />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>{t.settings.connectivity}</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.settings.backendStatus}</Text>
          <Text
            style={[
              styles.infoVal,
              { color: isOnline && backendReachable ? colors.accent : colors.danger },
            ]}
          >
            {isOnline && backendReachable ? t.common.online : t.common.offline}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.settings.rateCacheTime}</Text>
          <Text style={styles.infoVal}>
            {ratesBundle ? formatDateTime(ratesBundle.cachedAt, lang) : '—'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.settings.apiUrlLabel}</Text>
          <Text style={styles.infoVal}>{apiUrl}</Text>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => setServerModalOpen(true)}
          >
            <Text style={styles.secondaryBtnText}>{t.auth.serverUrlBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleClearCache}>
            <Text style={styles.secondaryBtnText}>{t.settings.clearCache}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>{t.settings.logout}</Text>
      </TouchableOpacity>

      <ServerConfigModal
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
      />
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
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 10,
  },
  infoKey: {
    fontSize: 13,
    color: colors.textMuted,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.primaryLight,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  logoutBtn: {
    backgroundColor: colors.dangerLight,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  logoutText: {
    color: colors.danger,
    fontWeight: '800',
    fontSize: 15,
  },
});
