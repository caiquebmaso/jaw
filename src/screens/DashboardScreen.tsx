import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Play, Square, PlusCircle, Clock, BellOff } from 'lucide-react-native';
import { theme, TRIGGER_LABELS } from '../constants/theme';
import { MonitoringSession, JawLog, UserConfig } from '../types';
import { JawScoreRing } from '../components/JawScoreRing';

const QUICK_INTERVALS = [
  { label: '1 min (teste)', value: 1 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '60 min', value: 60 },
];

const DURATIONS: { label: string; value: number | null }[] = [
  { label: 'Livre', value: null },
  { label: '1h', value: 1 },
  { label: '2h', value: 2 },
  { label: '4h', value: 4 },
];

interface DashboardScreenProps {
  config: UserConfig;
  activeSession: MonitoringSession | null;
  sessionLogs: JawLog[];
  nextNotificationAt: number | null;
  hasPermission: boolean;
  onOpenSettings: () => void;
  onStartSession: (intervalMinutes: number, plannedHours: number | null) => void;
  onFinishSession: () => void;
  onOpenQuickCheck: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  config,
  activeSession,
  sessionLogs,
  nextNotificationAt,
  hasPermission,
  onOpenSettings,
  onStartSession,
  onFinishSession,
  onOpenQuickCheck,
}) => {
  const [interval, setIntervalState] = useState(config.defaultIntervalMinutes || 30);
  const [duration, setDuration] = useState<number | null>(null);
  const [isCustom, setIsCustom] = useState(false);
  const [customVal, setCustomVal] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!activeSession || !nextNotificationAt) {
      setSecondsLeft(null);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.floor((nextNotificationAt - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [activeSession, nextNotificationAt]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m === 0 ? `${s}s` : `${m}m ${String(s).padStart(2, '0')}s`;
  };

  const confirmFinish = () => {
    Alert.alert(
      'Finalizar Sessão',
      'Encerrar o acompanhamento atual e salvar no histórico?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Encerrar',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onFinishSession();
          },
        },
      ]
    );
  };

  const handleStart = () => {
    const finalInterval = isCustom && parseInt(customVal, 10) > 0
      ? parseInt(customVal, 10)
      : interval;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onStartSession(finalInterval, duration);
  };

  // Verifica se acabou de registrar há menos de 20 segundos (proteção anti-spam)
  const lastLogTimestamp = sessionLogs.length > 0 ? sessionLogs[0].timestamp : 0;
  const inCooldown = Date.now() - lastLogTimestamp < 20000;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Aviso de permissão negada */}
      {!hasPermission && (
        <View style={styles.permissionBanner}>
          <BellOff size={18} color="#C2410C" />
          <View style={styles.permissionTextCol}>
            <Text style={styles.permissionTitle}>Notificações bloqueadas</Text>
            <Text style={styles.permissionSub}>
              Ative nas configurações do celular para receber os lembretes.
            </Text>
          </View>
          <TouchableOpacity style={styles.permissionBtn} onPress={onOpenSettings}>
            <Text style={styles.permissionBtnText}>Ativar</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeSession ? (
        /* SESSÃO ATIVA: DASHBOARD VIVO */
        <>
          <View style={styles.card}>
            <View style={styles.sessionTopBar}>
              <View>
                <Text style={styles.sessionName}>{activeSession.name}</Text>
                <Text style={styles.sessionMeta}>
                  Alertas a cada {activeSession.intervalMinutes}m
                  {activeSession.plannedHours ? ` • Meta: ${activeSession.plannedHours}h` : ''}
                </Text>
              </View>
              <TouchableOpacity style={styles.stopBtn} onPress={confirmFinish}>
                <Square size={12} color={theme.colors.danger} />
                <Text style={styles.stopBtnText}>Encerrar</Text>
              </TouchableOpacity>
            </View>

            {/* Anel do Jaw Score */}
            <View style={styles.ringSection}>
              <JawScoreRing
                score={activeSession.jawScore}
                totalChecks={activeSession.totalChecks}
              />
            </View>

            {/* Contadores dos 3 Estados */}
            <View style={styles.triStatsRow}>
              <View style={styles.triStatBox}>
                <Text style={[styles.triStatNum, { color: theme.colors.relaxed }]}>
                  {activeSession.relaxedCount}
                </Text>
                <Text style={styles.triStatLabel}>Afastados</Text>
              </View>
              <View style={styles.triStatDivider} />
              <View style={styles.triStatBox}>
                <Text style={[styles.triStatNum, { color: theme.colors.touching }]}>
                  {activeSession.touchingCount}
                </Text>
                <Text style={styles.triStatLabel}>Encostados</Text>
              </View>
              <View style={styles.triStatDivider} />
              <View style={styles.triStatBox}>
                <Text style={[styles.triStatNum, { color: theme.colors.clenching }]}>
                  {activeSession.clenchingCount}
                </Text>
                <Text style={styles.triStatLabel}>Apertando</Text>
              </View>
            </View>

            {/* Próxima notificação */}
            <View style={styles.nextPingBox}>
              <Clock size={14} color={theme.colors.textSecondary} />
              <Text style={styles.nextPingText}>
                Próximo alerta em{' '}
                <Text style={{ fontWeight: '700', color: theme.colors.textPrimary }}>
                  {secondsLeft !== null ? formatTimer(secondsLeft) : '--'}
                </Text>
              </Text>
            </View>

            {/* Botão de Check-in Consciente */}
            {inCooldown ? (
              <View style={styles.cooldownBox}>
                <Text style={styles.cooldownText}>
                  Check registrado agora. Relaxe a mandíbula e aguarde o próximo alerta.
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.checkInBtn}
                onPress={() => {
                  Haptics.selectionAsync();
                  onOpenQuickCheck();
                }}
                activeOpacity={0.85}
              >
                <PlusCircle size={18} color={theme.colors.actionPrimaryText} />
                <Text style={styles.checkInBtnText}>Registrar Check-in Agora</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Linha do Tempo da Sessão */}
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Linha do Tempo da Sessão</Text>
            {sessionLogs.length === 0 ? (
              <Text style={styles.emptyTimeline}>
                Nenhum check registrado nesta sessão ainda. Responda quando a notificação tocar.
              </Text>
            ) : (
              <View style={styles.timelineList}>
                {sessionLogs.slice(0, 8).map((log) => {
                  let dotColor = theme.colors.relaxed;
                  let statusLabel = 'Dentes afastados';

                  if (log.status === 'touching') {
                    dotColor = theme.colors.touching;
                    statusLabel = 'Encostado leve';
                  } else if (log.status === 'clenching') {
                    dotColor = theme.colors.clenching;
                    statusLabel = 'Apertando forte';
                  }

                  return (
                    <View key={log.id} style={styles.timelineRow}>
                      <View style={styles.timelineLeft}>
                        <View style={[styles.timelineDot, { backgroundColor: dotColor }]} />
                        <View>
                          <Text style={styles.timelineStatus}>{statusLabel}</Text>
                          {log.trigger && (
                            <Text style={styles.timelineTrigger}>
                              Contexto: {TRIGGER_LABELS[log.trigger] || log.trigger}
                            </Text>
                          )}
                        </View>
                      </View>
                      <Text style={styles.timelineTime}>{log.time}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </>
      ) : (
        /* ENTRE SESSÕES: PAINEL PRONTO PARA INICIAR NOVO CICLO */
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Iniciar Nova Sessão</Text>
          <Text style={styles.cardSubtitle}>
            Defina o ritmo e a duração do acompanhamento. Cada sessão começa com placar próprio zerado.
          </Text>

          <Text style={styles.fieldLabel}>Intervalo dos alertas</Text>
          <View style={styles.grid}>
            {QUICK_INTERVALS.map((opt) => {
              const selected = !isCustom && interval === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.chipBtn, selected && styles.chipBtnSelected]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setIsCustom(false);
                    setIntervalState(opt.value);
                  }}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[styles.chipBtn, isCustom && styles.chipBtnSelected]}
              onPress={() => {
                Haptics.selectionAsync();
                setIsCustom(true);
              }}
            >
              <Text style={[styles.chipText, isCustom && styles.chipTextSelected]}>
                Personalizado
              </Text>
            </TouchableOpacity>
          </View>

          {isCustom && (
            <View style={styles.customInputRow}>
              <TextInput
                style={styles.input}
                placeholder="Minutos (ex: 2, 10, 25)"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
                value={customVal}
                onChangeText={setCustomVal}
              />
              <Text style={styles.unitLabel}>min</Text>
            </View>
          )}

          <Text style={styles.fieldLabel}>Duração do período</Text>
          <View style={styles.durationRow}>
            {DURATIONS.map((d) => {
              const selected = duration === d.value;
              return (
                <TouchableOpacity
                  key={d.label}
                  style={[styles.durBtn, selected && styles.durBtnSelected]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setDuration(d.value);
                  }}
                >
                  <Text style={[styles.durText, selected && styles.durTextSelected]}>
                    {d.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.startBtn} onPress={handleStart} activeOpacity={0.85}>
            <Play size={16} color={theme.colors.actionPrimaryText} />
            <Text style={styles.startBtnText}>Começar Sessão</Text>
          </TouchableOpacity>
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
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    gap: 12,
  },
  permissionTextCol: {
    flex: 1,
  },
  permissionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C2410C',
  },
  permissionSub: {
    fontSize: 11,
    color: '#9A3412',
  },
  permissionBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.borderRadius.xs,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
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
  sessionTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionName: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  sessionMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.clenchingSurface,
    borderWidth: 1,
    borderColor: theme.colors.clenchingBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.xs,
  },
  stopBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.danger,
  },
  ringSection: {
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  triStatsRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: 12,
  },
  triStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  triStatNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  triStatLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  triStatDivider: {
    width: 1,
    backgroundColor: theme.colors.surfaceBorder,
  },
  nextPingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  nextPingText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  checkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.sm,
  },
  checkInBtnText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  cooldownBox: {
    backgroundColor: theme.colors.relaxedSurface,
    borderWidth: 1,
    borderColor: theme.colors.relaxedBorder,
    padding: 12,
    borderRadius: theme.borderRadius.sm,
  },
  cooldownText: {
    color: theme.colors.relaxed,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptyTimeline: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  timelineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timelineStatus: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  timelineTrigger: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  timelineTime: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginTop: -6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipBtn: {
    flexBasis: '48%',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 11,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  chipBtnSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  chipTextSelected: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  unitLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durBtn: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  durBtnSelected: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  durText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  durTextSelected: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.sm,
    marginTop: 6,
  },
  startBtnText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 14,
    fontWeight: '700',
  },
});
