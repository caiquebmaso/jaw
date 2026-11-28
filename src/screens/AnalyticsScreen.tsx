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
import { Share2, Zap } from 'lucide-react-native';
import { theme } from '../constants/theme';
import {
  MonitoringSession,
  HourlyMetric,
  TriggerMetric,
  PainCheck,
} from '../types';
import { HourlyChart } from '../components/HourlyChart';

interface AnalyticsScreenProps {
  finishedSessions: MonitoringSession[];
  hourlyMetrics: HourlyMetric[];
  triggerMetrics: TriggerMetric[];
  todayPain: PainCheck | null;
  onSavePain: (level: number) => void;
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({
  finishedSessions,
  hourlyMetrics,
  triggerMetrics,
  todayPain,
  onSavePain,
}) => {
  const handleExport = async () => {
    Haptics.selectionAsync();

    const lines = [
      'Relatório Clínico Jaw — Bruxismo de Vigília',
      `Data: ${new Date().toLocaleDateString('pt-BR')}`,
      '',
    ];

    if (todayPain) {
      lines.push(`Dor / Fadiga Facial hoje: ${todayPain.level}/10`);
    }

    if (triggerMetrics.length > 0) {
      lines.push('Principais gatilhos de tensão:');
      triggerMetrics.forEach((t) => {
        lines.push(`• ${t.label}: ${t.percentage}% (${t.count} episódios)`);
      });
      lines.push('');
    }

    lines.push('Sessões Concluídas:');
    if (finishedSessions.length === 0) {
      lines.push('Nenhuma sessão finalizada ainda.');
    } else {
      finishedSessions.slice(0, 10).forEach((s) => {
        lines.push(
          `• ${s.name} (${s.date}): Jaw Score ${s.jawScore}/100 • ${s.totalChecks} checks (${s.relaxedCount} livres, ${s.touchingCount} encostados, ${s.clenchingCount} apertando)`
        );
      });
    }

    try {
      await Share.share({
        message: lines.join('\n'),
        title: 'Relatório Clínico - Jaw',
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Análise e Sessões</Text>
        <Text style={styles.subtitle}>
          Padrões horários, gatilhos comportamentais e evolução clínica.
        </Text>
      </View>

      {/* Gráfico Horário SVG */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Distribuição por Hora (Últimos 7 dias)</Text>
        <HourlyChart metrics={hourlyMetrics} />
      </View>

      {/* Top Gatilhos */}
      <View style={styles.card}>
        <View style={styles.rowHeader}>
          <Zap size={16} color={theme.colors.touching} />
          <Text style={styles.sectionTitle}>Gatilhos de Tensão</Text>
        </View>

        {triggerMetrics.length === 0 ? (
          <Text style={styles.emptyText}>
            Marque o contexto ao registrar que está encostando ou apertando para descobrir seus principais gatilhos.
          </Text>
        ) : (
          <View style={styles.triggersList}>
            {triggerMetrics.map((t) => (
              <View key={t.trigger} style={styles.triggerRow}>
                <View style={styles.triggerInfo}>
                  <Text style={styles.triggerLabel}>{t.label}</Text>
                  <Text style={styles.triggerPercent}>{t.percentage}%</Text>
                </View>
                <View style={styles.triggerBarTrack}>
                  <View
                    style={[styles.triggerBarFill, { width: `${t.percentage}%` }]}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Check-in Diário de Dor / Fadiga Facial */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Nível de Cansaço / Dor Facial Hoje (0–10)</Text>
        <View style={styles.painScaleRow}>
          {[0, 2, 4, 6, 8, 10].map((lvl) => {
            const selected = todayPain?.level === lvl;
            return (
              <TouchableOpacity
                key={lvl}
                style={[styles.painBtn, selected && styles.painBtnSelected]}
                onPress={() => {
                  Haptics.selectionAsync();
                  onSavePain(lvl);
                }}
              >
                <Text style={[styles.painText, selected && styles.painTextSelected]}>
                  {lvl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Histórico de Sessões */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Sessões Concluídas</Text>
        {finishedSessions.length === 0 ? (
          <Text style={styles.emptyText}>
            Encerre uma sessão no Painel para arquivar e comparar o Jaw Score aqui.
          </Text>
        ) : (
          <View style={styles.sessionsList}>
            {finishedSessions.map((s) => (
              <View key={s.id} style={styles.sessionItem}>
                <View style={styles.sessionLeft}>
                  <Text style={styles.sessionName}>{s.name}</Text>
                  <Text style={styles.sessionMeta}>
                    {s.date} • {s.totalChecks} checks • Intervalo {s.intervalMinutes}m
                  </Text>
                </View>
                <View style={styles.scorePill}>
                  <Text style={styles.scorePillNum}>{s.jawScore}</Text>
                  <Text style={styles.scorePillSub}>SCORE</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.exportBtn} onPress={handleExport} activeOpacity={0.8}>
        <Share2 size={16} color={theme.colors.textPrimary} />
        <Text style={styles.exportBtnText}>Exportar Relatório para o Dentista</Text>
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
  header: {
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    ...theme.shadow.card,
    gap: theme.spacing.md,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptyText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
  },
  triggersList: {
    gap: 10,
  },
  triggerRow: {
    gap: 4,
  },
  triggerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  triggerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  triggerPercent: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  triggerBarTrack: {
    height: 6,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  triggerBarFill: {
    height: '100%',
    backgroundColor: theme.colors.touching,
  },
  painScaleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  painBtn: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  painBtnSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  painText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  painTextSelected: {
    color: theme.colors.actionPrimaryText,
  },
  sessionsList: {
    gap: 10,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  sessionLeft: {
    gap: 2,
  },
  sessionName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  sessionMeta: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  scorePill: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
  },
  scorePillNum: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  scorePillSub: {
    fontSize: 8,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
    ...theme.shadow.card,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
});
