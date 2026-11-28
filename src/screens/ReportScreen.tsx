import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { DaySummary } from '../types';

interface ReportScreenProps {
  todaySummary: DaySummary;
  recentSummaries: DaySummary[];
}

export const ReportScreen: React.FC<ReportScreenProps> = ({
  todaySummary,
  recentSummaries,
}) => {
  const formatDayName = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const weekday = d.toLocaleDateString('pt-BR', { weekday: 'short' });
        return weekday.replace('.', '').toUpperCase();
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const handleShareReport = async () => {
    Haptics.selectionAsync();

    const lines = [
      '📋 *Relatório de Monitoramento - Jaw*',
      'Foco: Bruxismo de Vigília (Apertamento Dental)',
      `Data: ${new Date().toLocaleDateString('pt-BR')}`,
      '',
      `• Hoje: ${todaySummary.relaxedPercentage}% dentes desencostados (${todaySummary.relaxedCount} relaxados / ${todaySummary.clenchingCount} apertos)`,
    ];

    if (todaySummary.peakHour !== null) {
      lines.push(`• Horário crítico de aperto: ~${todaySummary.peakHour}:00`);
    }

    lines.push('', '📅 *Histórico dos últimos dias:*');
    recentSummaries.forEach((s) => {
      if (s.total > 0) {
        lines.push(`• ${s.date}: ${s.relaxedPercentage}% relaxado (${s.total} checagens)`);
      }
    });

    lines.push('', 'Gerado pelo aplicativo Jaw.');

    try {
      await Share.share({
        message: lines.join('\n'),
        title: 'Relatório Jaw - Bruxismo de Vigília',
      });
    } catch (error) {
      console.error('Erro ao compartilhar relatório:', error);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Relatório Simples</Text>
      <Text style={styles.screenSubtitle}>
        Evolução do relaxamento mandibular e detecção de padrões
      </Text>

      {/* Destaque de Horário Crítico */}
      <View style={styles.highlightCard}>
        <View style={styles.highlightIcon}>
          <Text style={styles.highlightEmoji}>🎯</Text>
        </View>
        <View style={styles.highlightContent}>
          <Text style={styles.highlightTitle}>Horário Crítico de Tensão</Text>
          <Text style={styles.highlightDescription}>
            {todaySummary.peakHour !== null
              ? `Maior concentração de aperto detectada às ~${todaySummary.peakHour}h. Fique mais atento nesse período.`
              : 'Sem padrão de pico detectado hoje ainda.'}
          </Text>
        </View>
      </View>

      {/* Gráfico de Barras dos Últimos 7 Dias */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Últimos 7 Dias (% Relaxado)</Text>
        <Text style={styles.cardSubtitle}>
          Quanto mais alta a barra verde, menos você apertou os dentes
        </Text>

        <View style={styles.barChartContainer}>
          {recentSummaries.slice().reverse().map((day) => {
            const hasData = day.total > 0;
            const barHeightPercentage = hasData ? Math.max(12, day.relaxedPercentage) : 6;

            return (
              <View key={day.date} style={styles.barColumn}>
                <Text style={styles.barPercentageText}>
                  {hasData ? `${day.relaxedPercentage}%` : '-'}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${barHeightPercentage}%`,
                        backgroundColor: hasData
                          ? day.relaxedPercentage >= 70
                            ? theme.colors.relaxed
                            : theme.colors.warning
                          : theme.colors.surfaceHover,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barDayText}>{formatDayName(day.date)}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Cartão de Resumo Clínico */}
      <View style={styles.metricsCard}>
        <Text style={styles.cardTitle}>Métricas de Vigília</Text>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total de checagens hoje</Text>
          <Text style={styles.metricValue}>{todaySummary.total}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Taxa de dentes livres</Text>
          <Text style={[styles.metricValue, { color: theme.colors.relaxed }]}>
            {todaySummary.relaxedPercentage}%
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Episódios de aperto</Text>
          <Text style={[styles.metricValue, { color: theme.colors.clenching }]}>
            {todaySummary.clenchingCount}
          </Text>
        </View>
      </View>

      {/* Botão de Exportação para Dentista */}
      <TouchableOpacity
        style={styles.shareButton}
        onPress={handleShareReport}
        activeOpacity={0.8}
      >
        <Text style={styles.shareButtonText}>
          📤 Exportar Resumo para o Dentista
        </Text>
      </TouchableOpacity>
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
  screenTitle: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  screenSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginTop: -8,
  },
  highlightCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  highlightIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
  },
  highlightEmoji: {
    fontSize: 20,
  },
  highlightContent: {
    flex: 1,
  },
  highlightTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  highlightDescription: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  chartCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  cardTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
    marginBottom: theme.spacing.lg,
  },
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 160,
    paddingTop: theme.spacing.sm,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    width: 14,
    height: 110,
    backgroundColor: theme.colors.surfaceHover,
    borderRadius: 7,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    marginVertical: 6,
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barPercentageText: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  barDayText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  metricsCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    gap: theme.spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  metricLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  metricValue: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  shareButton: {
    backgroundColor: theme.colors.surfaceHover,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  shareButtonText: {
    color: theme.colors.accent,
    fontSize: 15,
    fontWeight: '700',
  },
});
