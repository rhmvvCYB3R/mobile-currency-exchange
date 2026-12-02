import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme';

export function LanguageSwitch() {
  const { lang, setLanguage } = useLanguage();

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={[styles.pill, lang === 'en' && styles.pillActive]}
        onPress={() => setLanguage('en')}
      >
        <Text style={[styles.text, lang === 'en' && styles.textActive]}>EN</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.pill, lang === 'pl' && styles.pillActive]}
        onPress={() => setLanguage('pl')}
      >
        <Text style={[styles.text, lang === 'pl' && styles.textActive]}>PL</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: 8,
    padding: 2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  textActive: {
    color: '#FFFFFF',
  },
});
