import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { JawLog, DaySummary } from '../types';

interface HomeScreenProps {
  onRecord: (status: 'clenching' | 'relaxed') => void;
  todaySummary: DaySummary;
  recentLogs: JawLog[];
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onRecord,
  todaySummary,
  recentLogs,
}) => {
  const handlePressClenching = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onRecord('clenching');
  };

  const handlePressRelaxed = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onRecord('relaxed');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Mantra Clínico */}
      <View style={styles.mantraCard}>
        <Text style={styles.mantraTag}>POSTURA IDEAL</Text>
        <Text style={styles.mantraText}>
          Dentes desencostados • Lábios selados • Língua no palato
        </Text>
      </View>

      {/* Pergunta Principal */}
      <View style={styles.questionSection}>
        <Text style={styles.questionTitle}>Como estão seus dentes agora?</Text>
        <Text style={styles.questionSubtitle}>Toque para registrar seu estado:</Text>
      </View>

      {/* Os Dois Botões Gigantes Táteis */}
      <View style={styles.actionButtonsContainer}>
        {/* Botão Estou Apertando */}
        <TouchableOpacity
          style={[styles.bigButton, styles.clenchingButton]}
          onPress={handlePressClenching}
          activeOpacity={0.8}
        >
          <View style={styles.buttonIconBadgeClenching}>
            <Text style={styles.buttonEmoji}>🦷</Text>
          </View>
          <Text style={styles.clenchingTitle}>Estou Apertando</Text>
          <Text style={styles.buttonSubtitleClenching}>
            Dentes em contato ou mandíbula travada
          </Text>
        </TouchableOpacity>

        {/* Botão Estou Relaxado */}
        <TouchableOpacity
          style={[styles.bigButton, styles.relaxedButton]}
          onPress={handlePressRelaxed}
          activeOpacity={0.8}
        >
          <View style={styles.buttonIconBadgeRelaxed}>
            <Text style={styles.buttonEmoji}>✨</Text>
          </View>
          <Text style={styles.relaxedTitle}>Estou Relaxado</Text>
          <Text style={styles.buttonSubtitleRelaxed}>
            Espaço livre entre as arcadas dentárias
          </Text>
        </TouchableOpacity>
      </View>

      {/* Placar do Dia (Minimalista) */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryTitle}>Placar de Hoje</Text>
          <Text style={styles.summaryTotal}>
            {todaySummary.total} {todaySummary.total === 1 ? 'registro' : 'registros'}
          </Text>
        </View>

        {todaySummary.total > 0 ? (
          <>
            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${todaySummary.relaxedPercentage}%` },
                ]}
              />
            </View>

            <View style={styles.summaryStatsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValueRelaxed}>
                  {todaySummary.relaxedPercentage}%
                </Text>
                <Text style={styles.statLabel}>Relaxado ({todaySummary.relaxedCount})</Text>
              </View>

              <View style={styles.statItem}>
                <Text style={styles.statValueClenching}>
                  {todaySummary.clenchingPercentage}%
                </Text>
                <Text style={styles.statLabel}>Apertando ({todaySummary.clenchingCount})</Text>
              </View>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>
            Nenhum registro hoje ainda. Toque em um dos botões acima quando notar sua mandíbula.
          </Text>
        )}
      </View>

      {/* Mini Histórico das Últimas Checagens */}
      {recentLogs.length > 0 && (
        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>Últimas checagens de hoje</Text>
          <View style={styles.historyList}>
            {recentLogs.slice(0, 4).map((log) => {
              const isRelaxed = log.status === 'relaxed';
              return (
                <View key={log.id} style={styles.historyItem}>
                  <View style={styles.historyLeft}>
                    <View
                      style={[
                        styles.historyIndicator,
                        isRelaxed ? styles.historyIndicatorRelaxed : styles.historyIndicatorClenching,
                      ]}
                    />
                    <Text style={styles.historyStatusText}>
                      {isRelaxed ? 'Desencostado' : 'Apertando'}
                    </Text>
                  </View>
                  <Text style={styles.historyTimeText}>{log.time}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  mantraCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    alignItems: 'center',
  },
  mantraTag: {
    color: theme.colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  mantraText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  questionSection: {
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  questionTitle: {
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  questionSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  actionButtonsContainer: {
    gap: theme.spacing.md,
  },
  bigButton: {
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    borderWidth: 1.5,
  },
  clenchingButton: {
    backgroundColor: theme.colors.clenchingBg,
    borderColor: theme.colors.clenchingBorder,
  },
  buttonIconBadgeClenching: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  clenchingTitle: {
    color: theme.colors.clenching,
    fontSize: 20,
    fontWeight: '800',
  },
  buttonSubtitleClenching: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  relaxedButton: {
    backgroundColor: theme.colors.relaxedBg,
    borderColor: theme.colors.relaxedBorder,
  },
  buttonIconBadgeRelaxed: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  relaxedTitle: {
    color: theme.colors.relaxed,
    fontSize: 20,
    fontWeight: '800',
  },
  buttonSubtitleRelaxed: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  buttonEmoji: {
    fontSize: 22,
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  summaryTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  summaryTotal: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  progressBarBackground: {
    height: 12,
    backgroundColor: theme.colors.clenching,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.relaxed,
    borderRadius: 6,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValueRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 24,
    fontWeight: '800',
  },
  statValueClenching: {
    color: theme.colors.clenching,
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  historyCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  historyTitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  historyList: {
    gap: 8,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  historyIndicatorRelaxed: {
    backgroundColor: theme.colors.relaxed,
  },
  historyIndicatorClenching: {
    backgroundColor: theme.colors.clenching,
  },
  historyStatusText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  historyTimeText: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
});
