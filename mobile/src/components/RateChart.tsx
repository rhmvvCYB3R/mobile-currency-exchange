import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Polyline, Line } from 'react-native-svg';
import { colors } from '../theme';
import { HistoricalRatePoint } from '../types/api';

interface Props {
  points: HistoricalRatePoint[];
  width?: number;
  height?: number;
}

export function RateChart({ points, width: propWidth, height = 140 }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const width = propWidth ?? Math.max(240, Math.min(screenWidth - 64, 420));
  if (points.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>Not enough data points</Text>
      </View>
    );
  }

  const padding = 14;
  const values = points.map((p) => p.midRate);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 0.0001;

  const coords = points.map((pt, idx) => {
    const x = padding + (idx / (points.length - 1)) * (width - padding * 2);
    const y = padding + (1 - (pt.midRate - minVal) / range) * (height - padding * 2);
    return { x, y, pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const last = coords[coords.length - 1];

  return (
    <View style={styles.wrapper}>
      <Svg width={width} height={height}>
        <Line
          x1={padding}
          y1={padding}
          x2={width - padding}
          y2={padding}
          stroke={colors.border}
          strokeDasharray="4 4"
        />
        <Line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke={colors.border}
          strokeDasharray="4 4"
        />
        <Polyline
          fill="none"
          stroke={colors.primary}
          strokeWidth={2.5}
          points={polylinePoints}
        />
        <Circle cx={last.x} cy={last.y} r={4} fill={colors.accent} />
      </Svg>
      <View style={styles.axisRow}>
        <Text style={styles.axisText}>{points[0].effectiveDate}</Text>
        <Text style={styles.axisText}>{points[points.length - 1].effectiveDate}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  empty: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  axisRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  axisText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
