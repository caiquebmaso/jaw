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
import { MonitoringSession, DaySummary } from '../types';

interface ReportScreenProps {
  finishedSessions: MonitoringSession[];
  todaySummary: DaySummary;
}

export const ReportScreen: React.FC<ReportScreenProps> = ({
  finishedSessions,
  todaySummary,
}) => {
  const handleShare = async () => {
    Haptics.selectionAsync();

    const lines = [
      'Relatório de Sessões - Jaw (Bruxismo de Vigília)',
      `Data de emissão: ${new Date().toLocaleDateString('pt-BR')}`,
      '',
      `Resumo Geral de Hoje: ${todaySummary.relaxedPercentage}% desencostados (${todaySummary.total} verificações no total)`,
      '',
      'Histórico de Sessões Concluídas:',
    ];

    if (finishedSessions.length === 0) {
      lines.push('Nenhuma sessão finalizada ainda.');
    } else {
      finishedSessions.slice(0, 10).forEach((s, idx) => {
        const start = new Date(s.startedAt).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const end = s.endedAt
          ? new Date(s.endedAt).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Em curso';

        lines.push(
          `• Sessão #${finishedSessions.length - idx} (${s.date} ${start}-${end}): ${s.totalChecks} checks • ${s.relaxedPercentage}% livres / ${s.clenchingPercentage}% apertos`
        );
      });
    }

    try {
      await Share.share({
        message: lines.join('\n'),
        title: 'Relatório de Sessões - Jaw',
      });
    } catch (err) {
      console.error(err);
    }
  };

  const formatSessionTime = (ms: number) => {
    return new Date(ms).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (start: number, end: number | null) => {
    if (!end) return '';
    const diffMins = Math.round((end - start) / (60 * 1000));
    if (diffMins < 60) return `${diffMins} min`;
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Histórico de Sessões</Text>
        <Text style={styles.subtitle}>
          Cada sessão concluída fica registrada separadamente para você comparar sua evolução.
        </Text>
      </View>

      {/* Resumo Acumulado Geral do Dia */}
      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Acumulado de Hoje</Text>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Total de verificações</Text>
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
      </View>

      {/* Lista de Sessões Anteriores */}
      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Sessões Realizadas</Text>

        {finishedSessions.length === 0 ? (
          <Text style={styles.emptyText}>
            Nenhuma sessão concluída ainda. Inicie um acompanhamento na tela inicial e encerre quando terminar para salvar o resultado aqui.
          </Text>
        ) : (
          <View style={styles.sessionsList}>
            {finishedSessions.map((session, index) => {
              const sessionNumber = finishedSessions.length - index;
              const hasData = session.totalChecks > 0;
              const duration = formatDuration(session.startedAt, session.endedAt);

              return (
                <View key={session.id} style={styles.sessionItem}>
                  <View style={styles.sessionTopRow}>
                    <View style={styles.sessionMeta}>
                      <Text style={styles.sessionTitle}>Sessão #{sessionNumber}</Text>
                      <Text style={styles.sessionSub}>
                        {session.date} • {formatSessionTime(session.startedAt)} às{' '}
                        {session.endedAt ? formatSessionTime(session.endedAt) : ''}
                        {duration ? ` (${duration})` : ''}
                      </Text>
                      <Text style={styles.sessionInterval}>
                        Intervalo: a cada {session.intervalMinutes}m
                      </Text>
                    </View>

                    <View style={styles.sessionBadge}>
                      <Text
                        style={[
                          styles.sessionPercentText,
                          hasData && session.relaxedPercentage >= 70
                            ? { color: theme.colors.relaxed }
                            : { color: theme.colors.textPrimary },
                        ]}
                      >
                        {hasData ? `${session.relaxedPercentage}%` : '--'}
                      </Text>
                      <Text style={styles.sessionPercentSub}>livres</Text>
                    </View>
                  </View>

                  {hasData && (
                    <View style={styles.miniBarTrack}>
                      <View
                        style={[
                          styles.miniBarFill,
                          { width: `${session.relaxedPercentage}%` },
                        ]}
                      />
                    </View>
                  )}

                  <Text style={styles.sessionFootnote}>
                    {session.totalChecks} {session.totalChecks === 1 ? 'verificação' : 'verificações'} ({session.relaxedCount} livres / {session.clenchingCount} apertos)
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Botão de Compartilhar */}
      <TouchableOpacity style={styles.exportBtn} onPress={handleShare} activeOpacity={0.7}>
        <Text style={styles.exportBtnText}>Exportar Resumo para o Dentista</Text>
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
    gap: theme.spacing.md,
  },
  cardSectionTitle: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  sessionsList: {
    gap: theme.spacing.md,
  },
  sessionItem: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  sessionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionMeta: {
    flex: 1,
    gap: 2,
  },
  sessionTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  sessionSub: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  sessionInterval: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  sessionBadge: {
    alignItems: 'flex-end',
  },
  sessionPercentText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  sessionPercentSub: {
    color: theme.colors.textMuted,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  miniBarTrack: {
    height: 4,
    backgroundColor: theme.colors.clenchingBorder,
    borderRadius: 2,
    overflow: 'hidden',
    marginVertical: 4,
  },
  miniBarFill: {
    height: '100%',
    backgroundColor: theme.colors.relaxed,
  },
  sessionFootnote: {
    color: theme.colors.textMuted,
    fontSize: 11,
  },
  exportBtn: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  exportBtnText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
