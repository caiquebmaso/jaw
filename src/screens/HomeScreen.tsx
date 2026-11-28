import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { MonitoringSession, JawStatus } from '../types';

const INTERVAL_PRESETS = [
  { label: '1 min (teste)', value: 1 },
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '60 min', value: 60 },
];

const DURATION_PRESETS: { label: string; value: number | null }[] = [
  { label: 'Livre (até pausar)', value: null },
  { label: '1 hora', value: 1 },
  { label: '2 horas', value: 2 },
  { label: '4 horas', value: 4 },
];

interface HomeScreenProps {
  activeSession: MonitoringSession | null;
  nextNotificationAt: number | null;
  hasPermission: boolean;
  onOpenSettings: () => void;
  onStartSession: (intervalMinutes: number, plannedHours: number | null) => void;
  onFinishSession: () => void;
  onRecordStatus: (status: JawStatus) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  activeSession,
  nextNotificationAt,
  hasPermission,
  onOpenSettings,
  onStartSession,
  onFinishSession,
  onRecordStatus,
}) => {
  const [selectedInterval, setSelectedInterval] = useState(
    activeSession?.intervalMinutes || 30
  );
  const [selectedDuration, setSelectedDuration] = useState<number | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [justRecorded, setJustRecorded] = useState(false);

  // Timer regressivo até a próxima notificação
  useEffect(() => {
    if (!activeSession || !nextNotificationAt) {
      setSecondsRemaining(null);
      return;
    }

    const updateTimer = () => {
      const diffMs = nextNotificationAt - Date.now();
      const secs = Math.max(0, Math.floor(diffMs / 1000));
      setSecondsRemaining(secs);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeSession, nextNotificationAt]);

  const handleApplyCustom = () => {
    const val = parseInt(customInput, 10);
    if (!isNaN(val) && val > 0) {
      setSelectedInterval(val);
      Haptics.selectionAsync();
    }
  };

  const handleVote = (status: JawStatus) => {
    Haptics.impactAsync(
      status === 'clenching'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light
    );
    onRecordStatus(status);
    setJustRecorded(true);
    setTimeout(() => setJustRecorded(false), 20000);
  };

  const confirmFinish = () => {
    Alert.alert(
      'Encerrar Sessão',
      'Deseja finalizar esta sessão de monitoramento? Os resultados serão salvos no seu histórico.',
      [
        { text: 'Continuar Monitorando', style: 'cancel' },
        {
          text: 'Finalizar',
          style: 'default',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onFinishSession();
          },
        },
      ]
    );
  };

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Alerta se as permissões estiverem negadas */}
      {!hasPermission && (
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>Notificações desativadas</Text>
          <Text style={styles.permissionDesc}>
            Para votar direto pelo aviso sem abrir o app, ative as notificações nas configurações do aparelho.
          </Text>
          <TouchableOpacity
            style={styles.permissionBtn}
            onPress={onOpenSettings}
            activeOpacity={0.8}
          >
            <Text style={styles.permissionBtnText}>Ativar nas Configurações</Text>
          </TouchableOpacity>
        </View>
      )}

      {!activeSession ? (
        /* FLUXO: CONFIGURAR NOVA SESSÃO */
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nova Sessão de Acompanhamento</Text>
          <Text style={styles.cardSubtitle}>
            Cada sessão tem seu próprio placar zerado para você testar ou acompanhar períodos específicos.
          </Text>

          {/* 1. Intervalo */}
          <Text style={styles.sectionLabel}>1. Frequência das Notificações</Text>
          <View style={styles.presetsGrid}>
            {INTERVAL_PRESETS.map((opt) => {
              const isSelected = !isCustomMode && selectedInterval === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.presetBtn, isSelected && styles.presetBtnSelected]}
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

          {/* Tempo Personalizado */}
          <View style={styles.customRow}>
            <TouchableOpacity
              style={[styles.customToggle, isCustomMode && styles.customToggleActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setIsCustomMode(true);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.customToggleText, isCustomMode && styles.customToggleTextActive]}>
                Outro intervalo
              </Text>
            </TouchableOpacity>

            {isCustomMode && (
              <View style={styles.customInputGroup}>
                <TextInput
                  style={styles.customInput}
                  placeholder="Ex: 2, 8, 20"
                  placeholderTextColor={theme.colors.textMuted}
                  keyboardType="numeric"
                  value={customInput}
                  onChangeText={setCustomInput}
                />
                <Text style={styles.unitText}>min</Text>
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={handleApplyCustom}
                  activeOpacity={0.8}
                >
                  <Text style={styles.applyBtnText}>OK</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View style={styles.divider} />

          {/* 2. Duração do Período */}
          <Text style={styles.sectionLabel}>2. Período da Sessão</Text>
          <View style={styles.durationRow}>
            {DURATIONURATION_OPTIONS(DURATION_PRESETS, selectedDuration, setSelectedDuration)}
          </View>

          {/* Dica da Notificação */}
          <View style={styles.hintBox}>
            <Text style={styles.hintTitle}>Dica de Uso Prático</Text>
            <Text style={styles.hintText}>
              Quando o alarme tocar, basta deslizar ou tocar na notificação para responder diretamente nos botões [Apertando] ou [Desencostado], sem precisar desbloquear ou abrir o app.
            </Text>
          </View>

          {/* Botão de Iniciar */}
          <TouchableOpacity
            style={styles.startBtn}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onStartSession(selectedInterval, selectedDuration);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.startBtnText}>
              Começar Sessão ({selectedInterval} {selectedInterval === 1 ? 'minuto' : 'minutos'})
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* FLUXO: SESSÃO ATIVA EM ANDAMENTO */
        <View style={styles.card}>
          <View style={styles.activeHeader}>
            <View>
              <Text style={styles.activeTag}>SESSÃO ATIVA</Text>
              <Text style={styles.activeDetails}>
                Notificações a cada {activeSession.intervalMinutes} min
                {activeSession.plannedHours ? ` • Duração: ${activeSession.plannedHours}h` : ''}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.finishHeaderBtn}
              onPress={confirmFinish}
              activeOpacity={0.7}
            >
              <Text style={styles.finishHeaderBtnText}>Encerrar</Text>
            </TouchableOpacity>
          </View>

          {/* Cronômetro */}
          <View style={styles.timerContainer}>
            <Text style={styles.timerValue}>
              {secondsRemaining !== null ? formatCountdown(secondsRemaining) : '--'}
            </Text>
            <Text style={styles.timerSub}>até o próximo alerta de notificação</Text>
          </View>

          {/* Placar Exclusivo desta Sessão */}
          <View style={styles.sessionScoreCard}>
            <View style={styles.scoreTopRow}>
              <Text style={styles.scoreTitle}>Resultado Desta Sessão</Text>
              <Text style={styles.scoreTotal}>
                {activeSession.totalChecks} {activeSession.totalChecks === 1 ? 'verificação' : 'verificações'}
              </Text>
            </View>

            {activeSession.totalChecks > 0 ? (
              <View style={styles.scoreBarBlock}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${activeSession.relaxedPercentage}%` },
                    ]}
                  />
                </View>
                <View style={styles.barLabels}>
                  <Text style={styles.labelRelaxed}>
                    {activeSession.relaxedPercentage}% desencostados ({activeSession.relaxedCount})
                  </Text>
                  <Text style={styles.labelClenching}>
                    {activeSession.clenchingPercentage}% apertando ({activeSession.clenchingCount})
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.scoreEmpty}>
                Nenhum voto nesta sessão ainda. Vote direto pela notificação quando ela chegar ou pelos botões abaixo.
              </Text>
            )}
          </View>

          {/* Voto Manual no App */}
          <View style={styles.manualVoteSection}>
            {justRecorded ? (
              <View style={styles.justRecordedBox}>
                <Text style={styles.justRecordedTitle}>Voto registrado nesta sessão!</Text>
                <Text style={styles.justRecordedSub}>
                  Mantenha a postura correta. O próximo lembrete chegará no tempo programado.
                </Text>
              </View>
            ) : (
              <View style={styles.manualButtonsContainer}>
                <Text style={styles.manualPrompt}>
                  Como está sua mordida agora?
                </Text>
                <View style={styles.buttonsRow}>
                  <TouchableOpacity
                    style={[styles.voteButton, styles.voteButtonClenching]}
                    onPress={() => handleVote('clenching')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.voteTextClenching}>Apertando</Text>
                    <Text style={styles.voteSubText}>Dentes em contato</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.voteButton, styles.voteButtonRelaxed]}
                    onPress={() => handleVote('relaxed')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.voteTextRelaxed}>Desencostados</Text>
                    <Text style={styles.voteSubText}>Espaço livre</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Lembrete da Posição */}
      <View style={styles.postureCard}>
        <Text style={styles.postureTitle}>Posição Fisiológica de Repouso</Text>
        <Text style={styles.postureDesc}>
          Dentes afastados por 2 a 4 milímetros, lábios selados sem força e língua tocando suavemente o céu da boca atrás dos dentes da frente.
        </Text>
      </View>
    </ScrollView>
  );
};

function DURATIONURATION_OPTIONS(
  presets: { label: string; value: number | null }[],
  selected: number | null,
  onSelect: (val: number | null) => void
) {
  return presets.map((p) => {
    const isSelected = selected === p.value;
    return (
      <TouchableOpacity
        key={p.label}
        style={[styles.durationBtn, isSelected && styles.durationBtnSelected]}
        onPress={() => {
          Haptics.selectionAsync();
          onSelect(p.value);
        }}
        activeOpacity={0.7}
      >
        <Text style={[styles.durationText, isSelected && styles.durationTextSelected]}>
          {p.label}
        </Text>
      </TouchableOpacity>
    );
  });
}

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
  permissionCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  permissionTitle: {
    color: '#C2410C',
    fontSize: 14,
    fontWeight: '700',
  },
  permissionDesc: {
    color: '#9A3412',
    fontSize: 12,
    lineHeight: 18,
  },
  permissionBtn: {
    backgroundColor: '#EA580C',
    paddingVertical: 10,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: 4,
  },
  permissionBtnText: {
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
  sectionLabel: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: theme.spacing.xs,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  presetBtn: {
    flexBasis: '48%',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  presetBtnSelected: {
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
  customRow: {
    gap: theme.spacing.sm,
  },
  customToggle: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  customToggleActive: {
    borderColor: theme.colors.actionPrimary,
  },
  customToggleText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  customToggleTextActive: {
    color: theme.colors.textPrimary,
  },
  customInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  customInput: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  unitText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  applyBtn: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.sm,
  },
  applyBtnText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceBorder,
    marginVertical: theme.spacing.xs,
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  durationBtn: {
    flexBasis: '48%',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  durationBtnSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  durationText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  durationTextSelected: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  hintBox: {
    backgroundColor: theme.colors.surfaceSubtle,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    gap: 4,
  },
  hintTitle: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  hintText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  startBtn: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  startBtnText: {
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
  activeDetails: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  finishHeaderBtn: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.xs,
  },
  finishHeaderBtnText: {
    color: theme.colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  timerContainer: {
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  timerValue: {
    color: theme.colors.textPrimary,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  timerSub: {
    color: theme.colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  sessionScoreCard: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  scoreTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreTitle: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  scoreTotal: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  scoreBarBlock: {
    gap: theme.spacing.xs,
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
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 11,
    fontWeight: '600',
  },
  labelClenching: {
    color: theme.colors.clenching,
    fontSize: 11,
    fontWeight: '600',
  },
  scoreEmpty: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  manualVoteSection: {
    gap: theme.spacing.sm,
  },
  manualPrompt: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  manualButtonsContainer: {
    gap: theme.spacing.sm,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  voteButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  voteButtonClenching: {
    backgroundColor: theme.colors.clenchingSurface,
    borderColor: theme.colors.clenchingBorder,
  },
  voteButtonRelaxed: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  voteTextClenching: {
    color: theme.colors.clenching,
    fontSize: 14,
    fontWeight: '700',
  },
  voteTextRelaxed: {
    color: theme.colors.relaxed,
    fontSize: 14,
    fontWeight: '700',
  },
  voteSubText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  justRecordedBox: {
    backgroundColor: theme.colors.relaxedSurface,
    borderWidth: 1,
    borderColor: theme.colors.relaxedBorder,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
  },
  justRecordedTitle: {
    color: theme.colors.relaxed,
    fontSize: 13,
    fontWeight: '700',
  },
  justRecordedSub: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  postureCard: {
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
  postureDesc: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
