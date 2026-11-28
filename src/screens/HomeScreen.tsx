import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { SessionState, DaySummary, JawStatus } from '../types';

const INTERVAL_PRESETS = [15, 30, 45, 60, 90, 120];

interface HomeScreenProps {
  session: SessionState;
  todaySummary: DaySummary;
  onStartSession: (intervalMinutes: number) => void;
  onStopSession: () => void;
  onRecordStatus: (status: JawStatus) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  session,
  todaySummary,
  onStartSession,
  onStopSession,
  onRecordStatus,
}) => {
  const [selectedInterval, setSelectedInterval] = useState(session.intervalMinutes || 30);
  const [justRecorded, setJustRecorded] = useState(false);
  const [countdownMinutes, setCountdownMinutes] = useState<number | null>(null);

  // Calcula minutos restantes até a próxima notificação
  useEffect(() => {
    if (!session.isActive || !session.nextNotificationAt) {
      setCountdownMinutes(null);
      return;
    }

    const updateTimer = () => {
      const diffMs = session.nextNotificationAt! - Date.now();
      const mins = Math.max(0, Math.ceil(diffMs / (60 * 1000)));
      setCountdownMinutes(mins);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 15000);
    return () => clearInterval(interval);
  }, [session.isActive, session.nextNotificationAt]);

  const handleRecord = (status: JawStatus) => {
    Haptics.impactAsync(
      status === 'clenching'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light
    );
    onRecordStatus(status);
    setJustRecorded(true);
    setTimeout(() => setJustRecorded(false), 45000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!session.isActive ? (
        /* ESTADO 1: CONFIGURAÇÃO E INÍCIO DO MONITORAMENTO */
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Frequência de Monitoramento</Text>
          <Text style={styles.sectionDescription}>
            Escolha de quanto em quanto tempo o Jaw deve enviar uma notificação para você checar sua mandíbula.
          </Text>

          {/* Seletor de Intervalo */}
          <View style={styles.presetsGrid}>
            {INTERVAL_PRESETS.map((minutes) => {
              const isSelected = selectedInterval === minutes;
              return (
                <TouchableOpacity
                  key={minutes}
                  style={[styles.presetButton, isSelected && styles.presetButtonSelected]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedInterval(minutes);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>
                    {minutes < 60 ? `${minutes} min` : `${minutes / 60}h`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoBoxText}>
              Os dentistas recomendam intervalos de 30 a 60 minutos para reeducar o hábito involuntário de apertar os dentes durante o trabalho ou foco.
            </Text>
          </View>

          {/* Botão de Iniciar */}
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onStartSession(selectedInterval);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryActionText}>
              Iniciar Monitoramento ({selectedInterval} min)
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ESTADO 2: SESSÃO ATIVA (MONITORANDO) */
        <View style={styles.section}>
          {/* Card de Sessão em Andamento */}
          <View style={styles.activeCard}>
            <View style={styles.activeHeaderRow}>
              <Text style={styles.activeStatusLabel}>MONITORAMENTO EM CURSO</Text>
              <Text style={styles.activeIntervalLabel}>A cada {session.intervalMinutes}m</Text>
            </View>

            <View style={styles.timerBlock}>
              <Text style={styles.timerValue}>
                {countdownMinutes !== null && countdownMinutes > 0
                  ? `~${countdownMinutes} min`
                  : 'Em breve'}
              </Text>
              <Text style={styles.timerSubtitle}>
                até a próxima notificação no seu celular
              </Text>
            </View>

            <TouchableOpacity
              style={styles.stopButton}
              onPress={() => {
                Haptics.selectionAsync();
                onStopSession();
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.stopButtonText}>Pausar Monitoramento</Text>
            </TouchableOpacity>
          </View>

          {/* Registro Voluntário / Anti-spam */}
          <View style={styles.checkCard}>
            <Text style={styles.checkTitle}>Checagem de Mandíbula</Text>

            {justRecorded || (session.lastLogAt && Date.now() - session.lastLogAt < 45000) ? (
              <View style={styles.recordedFeedbackBox}>
                <Text style={styles.recordedFeedbackTitle}>
                  Registro confirmado
                </Text>
                <Text style={styles.recordedFeedbackSub}>
                  Você acabou de responder. Mantenha os dentes desencostados e aguarde o próximo alerta.
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.checkSubtitle}>
                  Sentiu tensão muscular agora ou quer responder antes da notificação?
                </Text>

                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={[styles.statusButton, styles.statusButtonClenching]}
                    onPress={() => handleRecord('clenching')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.statusButtonTextClenching}>Estou Apertando</Text>
                    <Text style={styles.statusButtonHint}>Dentes em contato</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.statusButton, styles.statusButtonRelaxed]}
                    onPress={() => handleRecord('relaxed')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.statusButtonTextRelaxed}>Desencostados</Text>
                    <Text style={styles.statusButtonHint}>Espaço livre na boca</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      )}

      {/* Resumo do Dia */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryHeaderRow}>
          <Text style={styles.summaryTitle}>Atividade de Hoje</Text>
          <Text style={styles.summaryTotalCount}>
            {todaySummary.total} {todaySummary.total === 1 ? 'registro' : 'registros'}
          </Text>
        </View>

        {todaySummary.total > 0 ? (
          <View style={styles.ratioBarContainer}>
            <View style={styles.ratioBarTrack}>
              <View
                style={[
                  styles.ratioBarRelaxed,
                  { width: `${todaySummary.relaxedPercentage}%` },
                ]}
              />
            </View>
            <View style={styles.ratioStatsRow}>
              <Text style={styles.ratioTextRelaxed}>
                {todaySummary.relaxedPercentage}% desencostados ({todaySummary.relaxedCount})
              </Text>
              <Text style={styles.ratioTextClenching}>
                {todaySummary.clenchingPercentage}% apertando ({todaySummary.clenchingCount})
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.emptySummaryText}>
            Nenhuma verificação feita hoje. Inicie o monitoramento para começar.
          </Text>
        )}
      </View>

      {/* Postura de Referência */}
      <View style={styles.postureNote}>
        <Text style={styles.postureNoteText}>
          Fisiologia oral: dentes só devem se tocar na mastigação ou deglutição. Em repouso, lábios ficam selados sem força e dentes afastados por 2 a 4 milímetros.
        </Text>
      </View>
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
    gap: theme.spacing.xl,
  },
  section: {
    gap: theme.spacing.md,
  },
  sectionHeader: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionDescription: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: -4,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  presetButton: {
    flexBasis: '31%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  presetButtonSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  presetText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  presetTextSelected: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderLeftWidth: 2,
    borderLeftColor: theme.colors.surfaceBorder,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.xs,
  },
  infoBoxText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryActionButton: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  primaryActionText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 15,
    fontWeight: '700',
  },
  activeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  activeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeStatusLabel: {
    color: theme.colors.relaxed,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  activeIntervalLabel: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  timerBlock: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  timerValue: {
    color: theme.colors.textPrimary,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  timerSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  stopButton: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.xs,
    alignItems: 'center',
  },
  stopButtonText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  checkCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  checkTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  checkSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -4,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusButtonClenching: {
    backgroundColor: theme.colors.clenchingSurface,
    borderColor: theme.colors.clenchingBorder,
  },
  statusButtonRelaxed: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  statusButtonTextClenching: {
    color: theme.colors.clenching,
    fontSize: 15,
    fontWeight: '700',
  },
  statusButtonTextRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 15,
    fontWeight: '700',
  },
  statusButtonHint: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  recordedFeedbackBox: {
    backgroundColor: theme.colors.surfaceSubtle,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.xs,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  recordedFeedbackTitle: {
    color: theme.colors.relaxed,
    fontSize: 13,
    fontWeight: '700',
  },
  recordedFeedbackSub: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  summaryContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryTotalCount: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  ratioBarContainer: {
    gap: theme.spacing.sm,
  },
  ratioBarTrack: {
    height: 6,
    backgroundColor: theme.colors.clenching,
    borderRadius: 3,
    overflow: 'hidden',
  },
  ratioBarRelaxed: {
    height: '100%',
    backgroundColor: theme.colors.relaxed,
  },
  ratioStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ratioTextRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 12,
    fontWeight: '600',
  },
  ratioTextClenching: {
    color: theme.colors.clenching,
    fontSize: 12,
    fontWeight: '600',
  },
  emptySummaryText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  postureNote: {
    paddingHorizontal: theme.spacing.xs,
  },
  postureNoteText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
