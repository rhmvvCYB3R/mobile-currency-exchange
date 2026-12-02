import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme';

const DISMISS_KEY = 'mce_pwa_banner_dismissed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPwaBanner() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      Boolean(nav.standalone) ||
      Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if (isStandalone) return;

    const ua = nav.userAgent || '';
    const iosDetected = /iPhone|iPad|iPod/i.test(ua);
    setIsIos(iosDetected);

    AsyncStorage.getItem(DISMISS_KEY).then((val) => {
      if (val !== '1') {
        setVisible(true);
      }
    });

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const onInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (Platform.OS !== 'web' || !visible) {
    return null;
  }

  const handleDismiss = async () => {
    setVisible(false);
    await AsyncStorage.setItem(DISMISS_KEY, '1');
  };

  const handleAction = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
      }
      setDeferredPrompt(null);
    } else {
      setGuideOpen(true);
    }
  };

  const description = deferredPrompt
    ? t.pwa.descPrompt
    : isIos
      ? t.pwa.descIos
      : t.pwa.descManual;

  return (
    <>
      <View style={styles.banner}>
        <View style={styles.iconBox}>
          <Ionicons name="download-outline" size={18} color="#FFFFFF" />
        </View>

        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={1}>
            {t.pwa.title}
          </Text>
          <Text style={styles.desc} numberOfLines={2}>
            {description}
          </Text>
        </View>

        <TouchableOpacity style={styles.actionBtn} onPress={handleAction} activeOpacity={0.85}>
          <Text style={styles.actionText}>
            {deferredPrompt ? t.pwa.installBtn : t.pwa.howToBtn}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.closeBtn}
          onPress={handleDismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={guideOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGuideOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.pwa.iosStepsTitle}</Text>
              <TouchableOpacity onPress={() => setGuideOpen(false)}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalBody}>
              {isIos ? t.pwa.iosStepsBody : t.pwa.manualStepsBody}
            </Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setGuideOpen(false)}>
              <Text style={styles.modalBtnText}>{t.common.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.cardObsidian,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#232938',
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  desc: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 1,
  },
  actionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    flexShrink: 0,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
    flexShrink: 0,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(25,28,31,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 420,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.dark,
  },
  modalBody: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
    marginBottom: 18,
  },
  modalBtn: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
