import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { InstallPwaBanner } from './src/components/InstallPwaBanner';
import { LanguageSwitch } from './src/components/LanguageSwitch';
import { OfflineBanner } from './src/components/OfflineBanner';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { ExchangeScreen } from './src/screens/ExchangeScreen';
import { InfoScreen } from './src/screens/InfoScreen';
import { RatesScreen } from './src/screens/RatesScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { WalletScreen } from './src/screens/WalletScreen';
import { colors } from './src/theme';
import { useResponsive } from './src/utils/responsive';

type TabKey = 'wallet' | 'rates' | 'exchange' | 'history' | 'info';

function MainShell() {
  const { t } = useLanguage();
  const { token, user, bootstrapping } = useAuth();
  const { isDesktop } = useResponsive();
  const [activeTab, setActiveTab] = useState<TabKey>('wallet');
  const [tradeCurrency, setTradeCurrency] = useState<string>('EUR');
  const [tradeAction, setTradeAction] = useState<'BUY' | 'SELL'>('BUY');

  if (bootstrapping) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!token) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <InstallPwaBanner />
        <OfflineBanner />
        <AuthScreen />
      </SafeAreaView>
    );
  }

  const navigateToTrade = (currency?: string, action: 'BUY' | 'SELL' = 'BUY') => {
    if (currency) setTradeCurrency(currency);
    setTradeAction(action);
    setActiveTab('exchange');
  };

  const tabs: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'wallet', label: t.tabs.wallet, icon: 'home-outline' },
    { key: 'rates', label: t.tabs.rates, icon: 'trending-up-outline' },
    { key: 'exchange', label: t.tabs.exchange, icon: 'swap-horizontal-outline' },
    { key: 'history', label: t.tabs.history, icon: 'time-outline' },
    { key: 'info', label: t.tabs.info, icon: 'information-circle-outline' },
  ];

  const renderScreen = () => {
    switch (activeTab) {
      case 'wallet':
        return (
          <WalletScreen
            onGoToExchange={(code) => navigateToTrade(code, 'BUY')}
            onGoToRates={() => setActiveTab('rates')}
            onGoToInfo={() => setActiveTab('info')}
          />
        );
      case 'rates':
        return <RatesScreen onSelectForTrade={(code, act) => navigateToTrade(code, act)} />;
      case 'exchange':
        return <ExchangeScreen initialCurrency={tradeCurrency} initialAction={tradeAction} />;
      case 'history':
        return <TransactionsScreen />;
      case 'info':
        return <InfoScreen />;
    }
  };

  if (isDesktop) {
    return (
      <SafeAreaView style={styles.desktopRoot}>
        {/* Left Fintech Sidebar */}
        <View style={styles.sidebar}>
          <View style={styles.sidebarTop}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>{t.common.appName}</Text>
            </View>
            <Text style={styles.brandSub}>{t.common.simulatedShort}</Text>
          </View>

          <View style={styles.navList}>
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.navItem, active && styles.navItemActive]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <Ionicons
                    name={tab.icon}
                    size={20}
                    color={active ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sidebarBottom}>
            <View style={styles.langWrap}>
              <Text style={styles.langCaption}>{t.common.language}</Text>
              <LanguageSwitch />
            </View>
            <View style={styles.userMini}>
              <View style={styles.userDot}>
                <Text style={styles.userDotText}>
                  {(user?.fullName ?? 'U').slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userMiniName} numberOfLines={1}>
                  {user?.fullName}
                </Text>
                <Text style={styles.userMiniEmail} numberOfLines={1}>
                  {user?.email}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Main Workspace */}
        <View style={styles.desktopMain}>
          <InstallPwaBanner />
          <OfflineBanner />
          <View style={styles.desktopBody}>{renderScreen()}</View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t.common.appName}</Text>
        <LanguageSwitch />
      </View>

      <InstallPwaBanner />
      <OfflineBanner />

      <View style={styles.body}>{renderScreen()}</View>

      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.key)}
            >
              <Ionicons
                name={tab.icon}
                size={21}
                color={active ? colors.primary : colors.textMuted}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <NetworkProvider>
          <AuthProvider>
            <StatusBar style="dark" />
            <MainShell />
          </AuthProvider>
        </NetworkProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.bg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.dark,
  },
  body: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingVertical: 7,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  tabLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  // Desktop Sidebar Layout
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.bg,
  },
  sidebar: {
    width: 248,
    backgroundColor: colors.card,
    borderRightWidth: 1,
    borderRightColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 22,
    justifyContent: 'space-between',
  },
  sidebarTop: {
    paddingHorizontal: 6,
    marginBottom: 20,
  },
  brandBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cardObsidian,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
    fontWeight: '600',
  },
  navList: {
    flex: 1,
    gap: 6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  navItemActive: {
    backgroundColor: colors.primaryLight,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  sidebarBottom: {
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingTop: 14,
  },
  langWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  userMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDotText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  userMiniName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
  },
  userMiniEmail: {
    fontSize: 11,
    color: colors.textMuted,
  },
  desktopMain: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  desktopBody: {
    flex: 1,
  },
});
