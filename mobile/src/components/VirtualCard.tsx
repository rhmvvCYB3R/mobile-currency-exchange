import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme';
import { useResponsive } from '../utils/responsive';

interface Props {
  holderName: string;
  userId?: number;
}

export function VirtualCard({ holderName, userId = 1 }: Props) {
  const { t } = useLanguage();
  const { width } = useResponsive();
  const isCompact = width < 390;
  const [revealed, setRevealed] = useState(false);

  const last4 = String(4800 + (userId % 99)).padStart(4, '0');
  const cardNumber = revealed
    ? `4539  8104  2026  ${last4}`
    : `••••  ••••  ••••  ${last4}`;
  const cvv = revealed ? '404' : '•••';

  return (
    <View style={styles.card}>
      {/* Subtle layered geometric background shapes */}
      <View style={styles.glowCircleTop} />
      <View style={styles.glowCircleBottom} />

      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <Text style={styles.brandMark}>KIYU NBP</Text>
          <View style={styles.virtualPill}>
            <Text style={styles.virtualPillText}>{t.wallet.cardSubtitle}</Text>
          </View>
        </View>

        {/* Contactless icon */}
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M8.5 14.5C9.3 13.7 9.7 12.9 9.7 12C9.7 11.1 9.3 10.3 8.5 9.5"
            stroke="#A5B4FC"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Path
            d="M11.5 16.5C12.8 15.2 13.5 13.7 13.5 12C13.5 10.3 12.8 8.8 11.5 7.5"
            stroke="#C7D2FE"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Path
            d="M14.5 18.5C16.3 16.7 17.3 14.5 17.3 12C17.3 9.5 16.3 7.3 14.5 5.5"
            stroke="#E0E7FF"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </Svg>
      </View>

      {/* EMV Chip + Reveal button */}
      <View style={styles.middleRow}>
        <Svg width={38} height={28} viewBox="0 0 38 28" fill="none">
          <Rect x={0.5} y={0.5} width={37} height={27} rx={5} fill="#E5C158" stroke="#FDE68A" />
          <Path d="M12 1V27M26 1V27M1 10H12M26 10H37M1 18H12M26 18H37" stroke="#A16207" strokeWidth={1.2} />
        </Svg>

        <TouchableOpacity
          style={styles.revealBtn}
          onPress={() => setRevealed((prev) => !prev)}
          activeOpacity={0.8}
        >
          <Ionicons
            name={revealed ? 'eye-off-outline' : 'eye-outline'}
            size={14}
            color="#E5E7EB"
          />
          <Text style={styles.revealText}>
            {revealed ? t.wallet.cardHideDetails : t.wallet.cardShowDetails}
          </Text>
        </TouchableOpacity>
      </View>

      <Text
        style={[
          styles.cardNumber,
          isCompact && { fontSize: 16, letterSpacing: 1 },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {cardNumber}
      </Text>

      <View style={styles.bottomRow}>
        <View style={styles.metaGroup}>
          <Text style={styles.metaLabel}>{t.wallet.cardHolder}</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {(holderName || 'STUDENT USER').toUpperCase()}
          </Text>
        </View>

        <View style={styles.metaSmall}>
          <Text style={styles.metaLabel}>{t.wallet.cardExpires}</Text>
          <Text style={styles.metaValue}>12/29</Text>
        </View>

        <View style={styles.metaSmall}>
          <Text style={styles.metaLabel}>{t.wallet.cardCvv}</Text>
          <Text style={styles.metaValue}>{cvv}</Text>
        </View>

        <View style={styles.networkCircles}>
          <View style={[styles.netCircle, { backgroundColor: 'rgba(235, 0, 27, 0.85)' }]} />
          <View
            style={[
              styles.netCircle,
              { backgroundColor: 'rgba(247, 158, 27, 0.85)', marginLeft: -10 },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardObsidian,
    borderRadius: 20,
    padding: 20,
    marginBottom: 18,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  glowCircleTop: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(0, 117, 235, 0.24)',
    top: -90,
    right: -50,
  },
  glowCircleBottom: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
    bottom: -70,
    left: -40,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  brandMark: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  virtualPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 1,
  },
  virtualPillText: {
    color: '#D1D5DB',
    fontSize: 10,
    fontWeight: '600',
  },
  middleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  revealText: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '600',
  },
  cardNumber: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 18,
    fontVariant: ['tabular-nums'],
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaGroup: {
    flex: 1,
  },
  metaSmall: {
    alignItems: 'flex-start',
  },
  metaLabel: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  networkCircles: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  netCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
});
