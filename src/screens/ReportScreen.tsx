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
  const handleShare = async () => {
    Haptics.selectionAsync();

    const lines = [
      'Relatório de Monitoramento - Jaw',
      'Controle de Bruxismo de Vigília',
      `Data de emissão: ${new Date().toLocaleDateString('pt-BR')}`,
      '',
      `Hoje: ${todaySummary.relaxedPercentage}% dentes livres (${todaySummary.relaxedCount} relaxados / ${todaySummary.clenchingCount} apertos)`,
    ];

    if (todaySummary.peakHour !== null) {
      lines.push(`Horário de maior tensão detectado: ~${todaySummary.peakHour}:00`);
    }

    lines.push('', 'Histórico recente:');
    recentSummaries.forEach((s) => {
      if (s.total > 0) {
        lines.push(`• ${s.date}: ${s.relaxedPercentage}% relaxado (${s.total} checagens)`);
      }
    });

    try {
      await Share.share({
        message: lines.join('\n'),
        title: 'Relatório Jaw',
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Histórico e Estatísticas</Text>
        <Text style={styles.subtitle}>
          Acompanhamento do hábito de apertamento ao longo dos dias.
        </Text>
      </View>

      {/* Resumo de Hoje */}
      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Hoje</Text>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Total de checagens</Text>
          <Text style={styles.rowValue}>{todaySummary.total}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Taxa de dentes livres</Text>
          <Text style={[styles.rowValue, { color: theme.colors.relaxed }]}>
            {todaySummary.relaxedPercentage}%
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Episódios de aperto</Text>
          <Text style={[styles.rowValue, { color: theme.colors.clenching }]}>
            {todaySummary.clenchingCount}
          </Text>
        </View>

        {todaySummary.peakHour !== null && (
          <>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Pico de tensão</Text>
              <Text style={styles.rowValue}>~{todaySummary.peakHour}:00</Text>
            </View>
          </>
        )}
      </View>

      {/* Histórico dos 7 Dias */}
      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Últimos 7 Dias</Text>

        <View style={styles.daysList}>
          {recentSummaries.map((day) => {
            const hasData = day.total > 0;
            return (
              <View key={day.date} style={styles.dayItem}>
                <View style={styles.dayItemLeft}>
                  <Text style={styles.dayDateText}>{day.date}</Text>
                  <Text style={styles.dayTotalText}>
                    {hasData ? `${day.total} verificações` : 'Sem dados'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.dayPercentText,
                    hasData
                      ? { color: day.relaxedPercentage >= 70 ? theme.colors.relaxed : theme.colors.textPrimary }
                      : { color: theme.colors.textMuted },
                  ]}
                >
                  {hasData ? `${day.relaxedPercentage}%` : '-'}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity style={styles.exportButton} onPress={handleShare} activeOpacity={0.7}>
        <Text style={styles.exportButtonText}>Exportar Resumo para o Dentista</Text>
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
  headerBlock: {
    gap: theme.spacing.xs,
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    ...theme.shadow.card,
    gap: theme.spacing.sm,
  },
  cardSectionTitle: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  rowLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  rowValue: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceBorder,
  },
  daysList: {
    gap: theme.spacing.sm,
  },
  dayItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  dayItemLeft: {
    gap: 2,
  },
  dayDateText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  dayTotalText: {
    color: theme.colors.textMuted,
    fontSize: 11,
  },
  dayPercentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  exportButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  exportButtonText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
