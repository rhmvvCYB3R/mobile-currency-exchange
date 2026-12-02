import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ServerConfigModal } from '../components/ServerConfigModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { colors } from '../theme';
import { formatDateTime } from '../utils/exchangeCalc';
import { useResponsive } from '../utils/responsive';

export function InfoScreen() {
  const { t, lang } = useLanguage();
  const { user, logout } = useAuth();
  const { apiUrl, isOnline, backendReachable, ratesBundle, clearRatesCache } = useNetwork();
  const { isDesktop } = useResponsive();
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleClearCache = async () => {
    await clearRatesCache();
    setNotice(t.info.cacheCleared);
    if (Platform.OS !== 'web') Alert.alert(t.common.success, t.info.cacheCleared);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isDesktop && styles.desktopContent]}
    >
      <View style={[styles.inner, isDesktop && styles.desktopInner]}>
      <Text style={styles.title}>{t.info.title}</Text>

      {notice && (
        <View style={styles.noticeBox}>
          <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      )}

      {/* Academic / Educational Project Card */}
      <View style={styles.eduCard}>
        <View style={styles.eduBadge}>
          <Ionicons name="school-outline" size={14} color="#93C5FD" />
          <Text style={styles.eduBadgeText}>{t.info.academicBadge}</Text>
        </View>
        <Text style={styles.eduTitle}>{t.info.projectTitle}</Text>
        <Text style={styles.eduDesc}>{t.info.projectDesc}</Text>
      </View>

      {/* Creators Card */}
      <Text style={styles.sectionHeader}>{t.info.creatorsTitle}</Text>
      <View style={styles.groupedCard}>
        <View style={styles.creatorRow}>
          <View style={[styles.avatar, { backgroundColor: '#EBF4FF' }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>SK</Text>
          </View>
          <View style={styles.creatorBody}>
            <Text style={styles.creatorName}>Stoychev Kirilo</Text>
            <Text style={styles.creatorRole}>{t.info.creatorRole1}</Text>
          </View>
        </View>

        <View style={[styles.creatorRow, styles.rowBorder]}>
          <View style={[styles.avatar, { backgroundColor: '#E6F7F0' }]}>
            <Text style={[styles.avatarText, { color: colors.accent }]}>RY</Text>
          </View>
          <View style={styles.creatorBody}>
            <Text style={styles.creatorName}>Rahimov Yusif</Text>
            <Text style={styles.creatorRole}>{t.info.creatorRole2}</Text>
          </View>
        </View>
      </View>

      {/* Technology Stack Card */}
      <Text style={styles.sectionHeader}>{t.info.stackTitle}</Text>
      <View style={styles.groupedCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.info.stackMobile}</Text>
          <Text style={styles.infoVal}>React Native · TypeScript · Expo</Text>
        </View>
        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.stackBackend}</Text>
          <Text style={styles.infoVal}>Java 21 · Spring Boot 3.4</Text>
        </View>
        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.stackDb}</Text>
          <Text style={styles.infoVal}>PostgreSQL 16 · Flyway</Text>
        </View>
        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.stackApi}</Text>
          <Text style={styles.infoVal}>NBP Web API (api.nbp.pl)</Text>
        </View>
      </View>

      {/* Account & Connectivity Preferences */}
      <Text style={styles.sectionHeader}>{t.info.preferencesTitle}</Text>
      <View style={styles.groupedCard}>
        <View style={styles.userRow}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {(user?.fullName ?? 'U').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.fullName}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
          <LanguageSwitch />
        </View>

        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.backendStatus}</Text>
          <Text
            style={[
              styles.infoVal,
              { color: isOnline && backendReachable ? colors.accent : colors.danger },
            ]}
          >
            {isOnline && backendReachable ? t.common.online : t.common.offline}
          </Text>
        </View>

        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.rateCacheTime}</Text>
          <Text style={styles.infoVal}>
            {ratesBundle ? formatDateTime(ratesBundle.cachedAt, lang) : '—'}
          </Text>
        </View>

        <View style={[styles.infoRow, styles.rowBorder]}>
          <Text style={styles.infoKey}>{t.info.apiUrlLabel}</Text>
          <Text style={styles.infoVal}>{apiUrl}</Text>
        </View>
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => setServerModalOpen(true)}>
          <Text style={styles.secondaryBtnText}>{t.auth.serverUrlBtn}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleClearCache}>
          <Text style={styles.secondaryBtnText}>{t.info.clearCache}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>{t.info.logout}</Text>
      </TouchableOpacity>

      <ServerConfigModal visible={serverModalOpen} onClose={() => setServerModalOpen(false)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 36 },
  desktopContent: { padding: 28, alignItems: 'center' },
  inner: { width: '100%' },
  desktopInner: { maxWidth: 780 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.dark,
    marginBottom: 14,
  },
  noticeBox: {
    backgroundColor: colors.accentLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    color: '#065F46',
    fontSize: 13,
    fontWeight: '600',
  },
  eduCard: {
    backgroundColor: colors.cardObsidian,
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
  },
  eduBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(147, 197, 253, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  eduBadgeText: {
    color: '#93C5FD',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  eduTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  eduDesc: {
    color: '#D1D5DB',
    fontSize: 13,
    lineHeight: 19,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  groupedCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 18,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  creatorBody: {
    flex: 1,
  },
  creatorName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  creatorRole: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.dark,
  },
  userEmail: {
    fontSize: 12,
    color: colors.textMuted,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  infoKey: {
    fontSize: 13,
    color: colors.textMuted,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.dark,
    flexShrink: 1,
    textAlign: 'right',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.card,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: colors.dangerLight,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
});
