import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { theme } from '../constants/theme';

interface JawScoreRingProps {
  score: number;
  totalChecks: number;
  size?: number;
}

export const JawScoreRing: React.FC<JawScoreRingProps> = ({
  score,
  totalChecks,
  size = 136,
}) => {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalChecks === 0 ? 100 : Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  let ringColor = theme.colors.relaxed;
  let statusText = 'Mandíbula Leve';

  if (totalChecks === 0) {
    ringColor = theme.colors.surfaceBorder;
    statusText = 'Aguardando checks';
  } else if (score >= 75) {
    ringColor = theme.colors.relaxed;
    statusText = 'Postura Saudável';
  } else if (score >= 45) {
    ringColor = theme.colors.touching;
    statusText = 'Tensão Moderada';
  } else {
    ringColor = theme.colors.clenching;
    statusText = 'Sobrecarga Alta';
  }

  return (
    <View style={styles.container}>
      <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={size} height={size}>
          {/* Fundo do anel */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={theme.colors.surfaceSubtle}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progresso */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        <View style={styles.centerContent}>
          <Text style={styles.scoreLabel}>JAW SCORE</Text>
          <Text style={styles.scoreNumber}>{totalChecks === 0 ? '--' : score}</Text>
        </View>
      </View>

      <Text style={[styles.statusBadgeText, { color: totalChecks === 0 ? theme.colors.textMuted : ringColor }]}>
        {statusText}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreLabel: {
    color: theme.colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  scoreNumber: {
    color: theme.colors.textPrimary,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: 1,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
