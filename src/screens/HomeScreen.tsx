import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { SessionState, DaySummary, JawStatus } from '../types';

const PRESET_OPTIONS = [
  { label: '1 min (teste)', value: 1 },
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '60 min', value: 60 },
];

interface HomeScreenProps {
  session: SessionState;
  todaySummary: DaySummary;
  hasPermission: boolean;
  onOpenSettings: () => void;
  onStartSession: (intervalMinutes: number) => void;
  onStopSession: () => void;
  onRecordStatus: (status: JawStatus) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  session,
  todaySummary,
  hasPermission,
  onOpenSettings,
  onStartSession,
  onStopSession,
  onRecordStatus,
}) => {
  const [selectedInterval, setSelectedInterval] = useState(session.intervalMinutes || 30);
  const [customInput, setCustomInput] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [justRecorded, setJustRecorded] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  // Contador de tempo até a próxima notificação
  useEffect(() => {
    if (!session.isActive || !session.nextNotificationAt) {
      setSecondsRemaining(null);
      return;
    }

    const updateTimer = () => {
      const diffMs = session.nextNotificationAt! - Date.now();
      const secs = Math.max(0, Math.floor(diffMs / 1000));
      setSecondsRemaining(secs);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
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
    setTimeout(() => setJustRecorded(false), 30000);
  };

  const handleApplyCustom = () => {
    const parsed = parseInt(customInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setSelectedInterval(parsed);
      Haptics.selectionAsync();
    }
  };

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins === 0) {
      return `${secs}s`;
    }
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Aviso de Permissão Negada */}
      {!hasPermission && (
        <View style={styles.permissionAlertCard}>
          <Text style={styles.permissionAlertTitle}>Notificações desativadas</Text>
          <Text style={styles.permissionAlertDesc}>
            Você cancelou a permissão no aparelho. Para receber os lembretes no horário certo, ative as notificações nas configurações do seu celular.
          </Text>
          <TouchableOpacity
            style={styles.permissionAlertBtn}
            onPress={onOpenSettings}
            activeOpacity={0.8}
          >
            <Text style={styles.permissionAlertBtnText}>Ativar nas Configurações</Text>
          </TouchableOpacity>
        </View>
      )}

      {!session.isActive ? (
        /* ESTADO 1: CONFIGURAÇÃO DE TEMPO */
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Intervalo de Notificação</Text>
          <Text style={styles.cardSubtitle}>
            Defina de quanto em quanto tempo o Jaw deve lembrá-lo de checar a mandíbula.
          </Text>

          {/* Presets Rápidos */}
          <View style={styles.presetsGrid}>
            {PRESET_OPTIONS.map((opt) => {
              const isSelected = !isCustomMode && selectedInterval === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.presetButton, isSelected && styles.presetButtonSelected]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setIsCustomMode(false);
                    setSelectedInterval(opt.value);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Opção de Tempo Personalizado */}
          <View style={styles.customContainer}>
            <TouchableOpacity
              style={[styles.customToggle, isCustomMode && styles.customToggleActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setIsCustomMode(true);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.customToggleText, isCustomMode && styles.customToggleTextActive]}>
                Tempo Personalizado
              </Text>
            </TouchableOpacity>

            {isCustomMode && (
              <View style={styles.customInputRow}>
                <TextInput
                  style={styles.customTextInput}
                  placeholder="Ex: 2, 7, 20..."
                  placeholderTextColor={theme.colors.textMuted}
                  keyboardType="numeric"
                  value={customInput}
                  onChangeText={setCustomInput}
                />
                <Text style={styles.customInputUnit}>minutos</Text>
                <TouchableOpacity
                  style={styles.customApplyBtn}
                  onPress={handleApplyCustom}
                  activeOpacity={0.8}
                >
                  <Text style={styles.customApplyBtnText}>Definir</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Botão de Iniciar */}
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onStartSession(selectedInterval);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.startButtonText}>
              Iniciar Monitoramento ({selectedInterval} {selectedInterval === 1 ? 'minuto' : 'minutos'})
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ESTADO 2: SESSÃO ATIVA */
        <View style={styles.card}>
          <View style={styles.activeHeader}>
            <Text style={styles.activeTag}>MONITORAMENTO ATIVO</Text>
            <Text style={styles.activeInterval}>A cada {session.intervalMinutes} min</Text>
          </View>

          <View style={styles.timerDisplay}>
            <Text style={styles.timerNumber}>
              {secondsRemaining !== null ? formatCountdown(secondsRemaining) : '--'}
            </Text>
            <Text style={styles.timerLabel}>para a próxima notificação</Text>
          </View>

          {/* Área de Resposta / Anti-Spam */}
          <View style={styles.actionSection}>
            {justRecorded || (session.lastLogAt && Date.now() - session.lastLogAt < 30000) ? (
              <View style={styles.feedbackBox}>
                <Text style={styles.feedbackTitle}>Resposta registrada</Text>
                <Text style={styles.feedbackSub}>
                  Mantenha a mandíbula relaxada. O próximo alerta chegará no tempo programado.
                </Text>
              </View>
            ) : (
              <View style={styles.responseButtonsContainer}>
                <Text style={styles.responsePrompt}>
                  Como estão seus dentes neste momento?
                </Text>

                <View style={styles.buttonsRow}>
                  <TouchableOpacity
                    style={[styles.answerButton, styles.answerButtonClenching]}
                    onPress={() => handleRecord('clenching')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.answerTextClenching}>Apertando</Text>
                    <Text style={styles.answerSubText}>Dentes encostados</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.answerButton, styles.answerButtonRelaxed]}
                    onPress={() => handleRecord('relaxed')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.answerTextRelaxed}>Desencostados</Text>
                    <Text style={styles.answerSubText}>Espaço livre</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Botão de Pausar */}
          <TouchableOpacity
            style={styles.pauseButton}
            onPress={() => {
              Haptics.selectionAsync();
              onStopSession();
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.pauseButtonText}>Pausar Sessão</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Resumo de Hoje */}
      <View style={styles.card}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryTitle}>Resumo do Dia</Text>
          <Text style={styles.summaryCount}>
            {todaySummary.total} {todaySummary.total === 1 ? 'verificação' : 'verificações'}
          </Text>
        </View>

        {todaySummary.total > 0 ? (
          <View style={styles.barBlock}>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${todaySummary.relaxedPercentage}%` },
                ]}
              />
            </View>
            <View style={styles.barLabelsRow}>
              <Text style={styles.barLabelRelaxed}>
                {todaySummary.relaxedPercentage}% desencostados ({todaySummary.relaxedCount})
              </Text>
              <Text style={styles.barLabelClenching}>
                {todaySummary.clenchingPercentage}% apertando ({todaySummary.clenchingCount})
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.emptyText}>
            Nenhuma resposta hoje. Inicie o monitoramento para começar.
          </Text>
        )}
      </View>

      {/* Lembrete Postural Discreto */}
      <View style={styles.postureContainer}>
        <Text style={styles.postureTitle}>Posição de Repouso</Text>
        <Text style={styles.postureText}>
          Dentes nunca devem se tocar fora da mastigação. Mantenha 2 a 4 milímetros de espaço livre, lábios selados sem força e a ponta da língua relaxada no céu da boca.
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
    gap: theme.spacing.lg,
  },
  permissionAlertCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  permissionAlertTitle: {
    color: '#C2410C',
    fontSize: 14,
    fontWeight: '700',
  },
  permissionAlertDesc: {
    color: '#9A3412',
    fontSize: 12,
    lineHeight: 18,
  },
  permissionAlertBtn: {
    backgroundColor: '#EA580C',
    paddingVertical: 10,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: 2,
  },
  permissionAlertBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
  cardTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -4,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  presetButton: {
    flexBasis: '48%',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  presetButtonSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  presetText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  presetTextSelected: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  customContainer: {
    gap: theme.spacing.sm,
  },
  customToggle: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  customToggleActive: {
    borderColor: theme.colors.actionPrimary,
  },
  customToggleText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  customToggleTextActive: {
    color: theme.colors.textPrimary,
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  customTextInput: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  customInputUnit: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  customApplyBtn: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.sm,
  },
  customApplyBtnText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  startButton: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  startButtonText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  activeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeTag: {
    color: theme.colors.relaxed,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  activeInterval: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  timerDisplay: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  timerNumber: {
    color: theme.colors.textPrimary,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  timerLabel: {
    color: theme.colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  actionSection: {
    gap: theme.spacing.sm,
  },
  responsePrompt: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  responseButtonsContainer: {
    gap: theme.spacing.sm,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  answerButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  answerButtonClenching: {
    backgroundColor: theme.colors.clenchingSurface,
    borderColor: theme.colors.clenchingBorder,
  },
  answerButtonRelaxed: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  answerTextClenching: {
    color: theme.colors.clenching,
    fontSize: 14,
    fontWeight: '700',
  },
  answerTextRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 14,
    fontWeight: '700',
  },
  answerSubText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  feedbackBox: {
    backgroundColor: theme.colors.relaxedSurface,
    borderWidth: 1,
    borderColor: theme.colors.relaxedBorder,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
  },
  feedbackTitle: {
    color: theme.colors.relaxed,
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackSub: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  pauseButton: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  pauseButtonText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryCount: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  barBlock: {
    gap: theme.spacing.sm,
  },
  barTrack: {
    height: 6,
    backgroundColor: theme.colors.clenchingBorder,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: theme.colors.relaxed,
  },
  barLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabelRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 12,
    fontWeight: '600',
  },
  barLabelClenching: {
    color: theme.colors.clenching,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  postureContainer: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    gap: 4,
  },
  postureTitle: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  postureText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
