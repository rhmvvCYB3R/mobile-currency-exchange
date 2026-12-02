import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ServerConfigModal } from '../components/ServerConfigModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { ApiClientError } from '../services/api';
import { colors } from '../theme';
import { useResponsive } from '../utils/responsive';

export function AuthScreen() {
  const { t, errMsg } = useLanguage();
  const { apiUrl } = useNetwork();
  const { login, register } = useAuth();
  const { isDesktop } = useResponsive();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'name' | 'email' | 'password' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password || (mode === 'register' && !fullName.trim())) {
      setError(t.auth.validationMissing);
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError(t.auth.validationPassword);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), fullName.trim(), password);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(errMsg(err.code, err.message));
      } else {
        setError(errMsg('UNKNOWN'));
      }
    } finally {
      setLoading(false);
    }
  };

  const formContent = (
    <>
      {isDesktop && (
        <View style={styles.desktopFormTop}>
          <LanguageSwitch />
        </View>
      )}

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, mode === 'login' && styles.tabActive]}
          onPress={() => {
            setMode('login');
            setError(null);
          }}
        >
          <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
            {t.auth.loginTab}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === 'register' && styles.tabActive]}
          onPress={() => {
            setMode('register');
            setError(null);
          }}
        >
          <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
            {t.auth.registerTab}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'register' && (
        <View style={styles.field}>
          <Text style={styles.label}>{t.auth.fullName}</Text>
          <View
            style={[
              styles.inputWrap,
              focusedField === 'name' && styles.inputWrapFocused,
            ]}
          >
            <Ionicons
              name="person-outline"
              size={18}
              color={focusedField === 'name' ? colors.primary : colors.textMuted}
            />
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              placeholder="Jan Kowalski"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="words"
            />
          </View>
        </View>
      )}

      <View style={styles.field}>
        <Text style={styles.label}>{t.auth.email}</Text>
        <View
          style={[
            styles.inputWrap,
            focusedField === 'email' && styles.inputWrapFocused,
          ]}
        >
          <Ionicons
            name="mail-outline"
            size={18}
            color={focusedField === 'email' ? colors.primary : colors.textMuted}
          />
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            onFocus={() => setFocusedField('email')}
            onBlur={() => setFocusedField(null)}
            placeholder="user@example.com"
            placeholderTextColor="#9CA3AF"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>{t.auth.password}</Text>
        <View
          style={[
            styles.inputWrap,
            focusedField === 'password' && styles.inputWrapFocused,
          ]}
        >
          <Ionicons
            name="lock-closed-outline"
            size={18}
            color={focusedField === 'password' ? colors.primary : colors.textMuted}
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setFocusedField('password')}
            onBlur={() => setFocusedField(null)}
            placeholder="••••••"
            placeholderTextColor="#9CA3AF"
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={17} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.submitBtn, loading && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <View style={styles.submitInner}>
            <Text style={styles.submitText}>
              {mode === 'login' ? t.auth.signInBtn : t.auth.registerBtn}
            </Text>
            <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerPrimary}>{t.common.simulatedBadge}</Text>
        <Text style={styles.footerSecondary}>
          Stoychev Kirilo & Rahimov Yusif · {apiUrl}
        </Text>
      </View>
    </>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, isDesktop && styles.desktopBg]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.desktopScroll,
        ]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {isDesktop ? (
          <View style={styles.desktopCard}>
            <View style={styles.desktopHero}>
              <View style={styles.glowOne} />
              <View style={styles.glowTwo} />

              <View style={styles.heroBody}>
                <View style={styles.brandRow}>
                  <View style={styles.brandBadge}>
                    <Text style={styles.brandText}>KIYU NBP</Text>
                  </View>
                  <View style={styles.simPill}>
                    <Text style={styles.simPillText}>{t.common.simulatedShort}</Text>
                  </View>
                </View>

                <Text style={styles.title}>{t.auth.title}</Text>
                <Text style={styles.subtitle}>{t.auth.subtitle}</Text>

                <View style={styles.rateStrip}>
                  <Text style={styles.rateStripText}>
                    🇵🇱 PLN  ⇄  🇪🇺 EUR  ·  🇺🇸 USD  ·  🇬🇧 GBP
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.serverBtn, { alignSelf: 'flex-start' }]}
                onPress={() => setServerModalVisible(true)}
              >
                <Ionicons name="server-outline" size={13} color="#D1D5DB" />
                <Text style={styles.serverBtnText}>{t.auth.serverUrlBtn}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.desktopForm}>{formContent}</View>
          </View>
        ) : (
          <>
            <View style={styles.heroBanner}>
              <View style={styles.glowOne} />
              <View style={styles.glowTwo} />

              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.serverBtn}
                  onPress={() => setServerModalVisible(true)}
                >
                  <Ionicons name="server-outline" size={13} color="#D1D5DB" />
                  <Text style={styles.serverBtnText}>{t.auth.serverUrlBtn}</Text>
                </TouchableOpacity>
                <LanguageSwitch />
              </View>

              <View style={styles.heroBody}>
                <View style={styles.brandRow}>
                  <View style={styles.brandBadge}>
                    <Text style={styles.brandText}>KIYU NBP</Text>
                  </View>
                  <View style={styles.simPill}>
                    <Text style={styles.simPillText}>{t.common.simulatedShort}</Text>
                  </View>
                </View>

                <Text style={styles.title}>{t.auth.title}</Text>
                <Text style={styles.subtitle}>{t.auth.subtitle}</Text>

                <View style={styles.rateStrip}>
                  <Text style={styles.rateStripText}>
                    🇵🇱 PLN  ⇄  🇪🇺 EUR  ·  🇺🇸 USD  ·  🇬🇧 GBP
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.sheet}>{formContent}</View>
          </>
        )}
      </ScrollView>

      <ServerConfigModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.card,
  },
  desktopBg: {
    backgroundColor: colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.card,
  },
  desktopScroll: {
    backgroundColor: colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  desktopCard: {
    width: '100%',
    maxWidth: 920,
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  desktopHero: {
    flex: 0.9,
    backgroundColor: colors.cardObsidian,
    padding: 36,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    minHeight: 480,
  },
  desktopForm: {
    flex: 1.1,
    backgroundColor: colors.card,
    padding: 36,
    justifyContent: 'center',
  },
  desktopFormTop: {
    alignItems: 'flex-end',
    marginBottom: 18,
  },
  heroBanner: {
    backgroundColor: colors.cardObsidian,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 46,
    overflow: 'hidden',
    position: 'relative',
  },
  glowOne: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(0, 117, 235, 0.28)',
    top: -90,
    right: -60,
  },
  glowTwo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
    bottom: -60,
    left: -50,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  serverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  serverBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E5E7EB',
  },
  heroBody: {
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  brandBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  simPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  simPillText: {
    color: '#D1D5DB',
    fontSize: 10,
    fontWeight: '600',
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    lineHeight: 18,
  },
  rateStrip: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  rateStripText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '600',
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -22,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 999,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.dark,
    fontWeight: '700',
  },
  field: {
    marginBottom: 15,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 6,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputWrapFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.primary,
  },
  input: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.dark,
  },
  errorBox: {
    backgroundColor: colors.dangerLight,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    marginTop: 22,
    alignItems: 'center',
    gap: 3,
  },
  footerPrimary: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  footerSecondary: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
