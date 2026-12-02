import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiClientError } from '../services/api';
import { colors } from '../theme';

export function PendingRetryCard() {
  const { pendingAction, retryPendingAction, dismissPendingAction } = useAuth();
  const { t, errMsg } = useLanguage();
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (!pendingAction) return null;

  const handleRetry = async () => {
    setRetrying(true);
    setRetryError(null);
    try {
      await retryPendingAction();
      if (Platform.OS !== 'web') Alert.alert(t.common.success, t.wallet.topUpSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? errMsg(err.code, err.message) : errMsg('UNKNOWN');
      setRetryError(msg);
      if (Platform.OS !== 'web') Alert.alert(t.common.error, msg);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t.wallet.pendingRetryTitle}</Text>
      <Text style={styles.desc}>{t.wallet.pendingRetryDesc}</Text>
      <Text style={styles.meta}>
        {pendingAction.kind} • {pendingAction.amount} {pendingAction.currencyCode ?? 'PLN'}
      </Text>
      <Text style={styles.keyText}>Key: {pendingAction.idempotencyKey}</Text>
      {retryError && <Text style={styles.retryError}>{retryError}</Text>}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.dismissBtn} onPress={dismissPendingAction} disabled={retrying}>
          <Text style={styles.dismissText}>{t.common.cancel}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.retryBtn} onPress={handleRetry} disabled={retrying}>
          <Text style={styles.retryText}>
            {retrying ? t.common.loading : t.common.retrySafely}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.warningText,
    marginBottom: 4,
  },
  desc: {
    fontSize: 12,
    color: colors.warningText,
    lineHeight: 17,
    marginBottom: 6,
  },
  meta: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  keyText: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 8,
  },
  retryError: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  dismissBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  retryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
