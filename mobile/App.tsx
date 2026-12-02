import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitch } from './src/components/LanguageSwitch';
import { OfflineBanner } from './src/components/OfflineBanner';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { NetworkProvider } from './src/context/NetworkContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { ExchangeScreen } from './src/screens/ExchangeScreen';
import { RatesScreen } from './src/screens/RatesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { WalletScreen } from './src/screens/WalletScreen';
import { colors } from './src/theme';

type TabKey = 'wallet' | 'rates' | 'exchange' | 'history' | 'settings';

function MainShell() {
  const { t } = useLanguage();
  const { token, bootstrapping } = useAuth();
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
    { key: 'wallet', label: t.tabs.wallet, icon: 'wallet-outline' },
    { key: 'rates', label: t.tabs.rates, icon: 'trending-up-outline' },
    { key: 'exchange', label: t.tabs.exchange, icon: 'swap-horizontal-outline' },
    { key: 'history', label: t.tabs.history, icon: 'receipt-outline' },
    { key: 'settings', label: t.tabs.settings, icon: 'settings-outline' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t.common.appName}</Text>
        <LanguageSwitch />
      </View>

      <OfflineBanner />

      <View style={styles.body}>
        {activeTab === 'wallet' && (
          <WalletScreen onGoToExchange={(code) => navigateToTrade(code, 'BUY')} />
        )}
        {activeTab === 'rates' && (
          <RatesScreen onSelectForTrade={(code, act) => navigateToTrade(code, act)} />
        )}
        {activeTab === 'exchange' && (
          <ExchangeScreen initialCurrency={tradeCurrency} initialAction={tradeAction} />
        )}
        {activeTab === 'history' && <TransactionsScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </View>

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
    backgroundColor: colors.card,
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
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  body: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
});
