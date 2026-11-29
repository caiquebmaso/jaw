import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  AppState,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';

import { theme } from './src/constants/theme';
import {
  UserConfig,
  MonitoringSession,
  JawLog,
  HourlyMetric,
  TriggerMetric,
  PainCheck,
  JawStatus,
  JawTrigger,
} from './src/types';
import {
  getUserConfig,
  saveUserConfig,
  getActiveSession,
  startNewSession,
  recordCheck,
  finishActiveSession,
  getFinishedSessions,
  getSessionLogs,
  getHourlyMetrics,
  getTriggerMetrics,
  getTodayPainCheck,
  savePainCheck,
  clearAllData,
  isNotificationHandled,
  markNotificationHandled,
  DEFAULT_CONFIG,
} from './src/services/storage';
import {
  configureNotificationsAsync,
  checkNotificationPermissionAsync,
  openDeviceSettingsAsync,
  scheduleNextSessionNotification,
  cancelAllSessionNotifications,
  registerNotificationListener,
  ACTION_RELAXED,
  ACTION_TOUCHING,
  ACTION_CLENCHING,
} from './src/services/notifications';

import { BottomTabBar, MainTab } from './src/components/BottomTabBar';
import { QuickCheckModal } from './src/components/QuickCheckModal';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { ReliefScreen } from './src/screens/ReliefScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [config, setConfig] = useState<UserConfig>(DEFAULT_CONFIG);
  const [currentTab, setCurrentTab] = useState<MainTab>('dashboard');
  const [hasPermission, setHasPermission] = useState(true);

  const [activeSession, setActiveSession] = useState<MonitoringSession | null>(null);
  const [sessionLogs, setSessionLogs] = useState<JawLog[]>([]);
  const [finishedSessions, setFinishedSessions] = useState<MonitoringSession[]>([]);
  const [hourlyMetrics, setHourlyMetrics] = useState<HourlyMetric[]>([]);
  const [triggerMetrics, setTriggerMetrics] = useState<TriggerMetric[]>([]);
  const [todayPain, setTodayPain] = useState<PainCheck | null>(null);
  const [nextNotificationAt, setNextNotificationAt] = useState<number | null>(null);
  const [quickCheckVisible, setQuickCheckVisible] = useState(false);

  const loadAllData = useCallback(async () => {
    try {
      const [
        loadedConfig,
        active,
        finished,
        hourly,
        triggers,
        pain,
      ] = await Promise.all([
        getUserConfig(),
        getActiveSession(),
        getFinishedSessions(),
        getHourlyMetrics(7),
        getTriggerMetrics(),
        getTodayPainCheck(),
      ]);

      setConfig(loadedConfig);
      setActiveSession(active);
      setFinishedSessions(finished);
      setHourlyMetrics(hourly);
      setTriggerMetrics(triggers);
      setTodayPain(pain);

      if (active) {
        const logs = await getSessionLogs(active.id);
        setSessionLogs(logs);
      } else {
        setSessionLogs([]);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do app:', err);
    }
  }, []);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;

    async function bootstrap() {
      try {
        const granted = await configureNotificationsAsync();
        setHasPermission(granted);
      } catch (err) {
        console.warn('Erro ao configurar notificações no bootstrap:', err);
      }

      try {
        await loadAllData();
      } catch (err) {
        console.warn('Erro ao carregar dados no bootstrap:', err);
      }

      setIsReady(true);

      try {
        const latestConfig = await getUserConfig();
        
        // Verifica se o app foi aberto pelo toque em uma notificação (cold-start)
        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (lastResponse) {
          const actionId = lastResponse.actionIdentifier;
          const notifId = lastResponse.notification?.request?.identifier || `notif_${lastResponse.notification?.date || Date.now()}`;
          const responseKey = `${notifId}_${actionId}`;

          // Limpa as notificações pendentes na barra ao abrir o app
          try {
            await Notifications.dismissAllNotificationsAsync();
          } catch {}

          const alreadyHandled = await isNotificationHandled(responseKey);
          if (!alreadyHandled) {
            await markNotificationHandled(responseKey);

            let votedStatus: JawStatus | null = null;
            if (actionId === ACTION_RELAXED) votedStatus = 'relaxed';
            else if (actionId === ACTION_TOUCHING) votedStatus = 'touching';
            else if (actionId === ACTION_CLENCHING) votedStatus = 'clenching';

            if (votedStatus) {
              await recordCheck(votedStatus, 'notification_action');
              const active = await getActiveSession();
              if (active) {
                await scheduleNextSessionNotification(active.intervalMinutes, latestConfig);
              }
              await loadAllData();
            } else if (actionId === Notifications.DEFAULT_ACTION_IDENTIFIER) {
              // Somente abre o modal de check-in se o usuário tocou no corpo da notificação
              setQuickCheckVisible(true);
            }
          }
        }

        subscription = registerNotificationListener(
          () => {
            loadAllData();
          },
          () => {
            // Quando usuário toca na notificação, abre QuickCheckModal instantâneo
            setQuickCheckVisible(true);
          },
          latestConfig
        );
      } catch (err) {
        console.warn('Erro ao registrar listeners de notificação:', err);
      }
    }

    bootstrap();

    const appStateListener = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active') {
        const granted = await checkNotificationPermissionAsync();
        setHasPermission(granted);
        loadAllData();
      }
    });

    return () => {
      subscription?.remove();
      appStateListener.remove();
    };
  }, [loadAllData]);

  // Finaliza Onboarding inicial, salva preferências e já cria a primeira sessão
  const handleCompleteOnboarding = async (intervalMinutes: number, smartJitter: boolean) => {
    const granted = await configureNotificationsAsync();
    setHasPermission(granted);

    const newConfig: UserConfig = {
      ...config,
      hasCompletedOnboarding: true,
      defaultIntervalMinutes: intervalMinutes,
      smartJitter,
    };

    setConfig(newConfig);
    await saveUserConfig(newConfig);

    // Inicia primeira sessão ativa direto no Painel
    await startNewSession(intervalMinutes, null, smartJitter);
    const nextPing = await scheduleNextSessionNotification(intervalMinutes, newConfig);
    setNextNotificationAt(nextPing);

    await loadAllData();
    setCurrentTab('dashboard');
  };

  const handleStartSession = async (intervalMinutes: number, plannedHours: number | null) => {
    const newSession = await startNewSession(intervalMinutes, plannedHours, config.smartJitter);
    setActiveSession(newSession);

    const nextPing = await scheduleNextSessionNotification(intervalMinutes, config);
    setNextNotificationAt(nextPing);

    await loadAllData();
  };

  const handleFinishSession = async () => {
    await cancelAllSessionNotifications();
    setNextNotificationAt(null);
    await finishActiveSession();
    await loadAllData();
  };

  const handleSubmitVote = async (status: JawStatus, trigger?: JawTrigger) => {
    await recordCheck(status, 'app_manual', trigger);
    if (activeSession) {
      const nextPing = await scheduleNextSessionNotification(
        activeSession.intervalMinutes,
        config
      );
      setNextNotificationAt(nextPing);
    }
    await loadAllData();
  };

  const handleUpdateConfig = async (newConfig: UserConfig) => {
    setConfig(newConfig);
    await saveUserConfig(newConfig);
  };

  const handleSavePain = async (level: number) => {
    const saved = await savePainCheck(level);
    setTodayPain(saved);
  };

  const handleClearData = async () => {
    await cancelAllSessionNotifications();
    setNextNotificationAt(null);
    await clearAllData();
    await loadAllData();
  };

  const handleResetOnboarding = async () => {
    await cancelAllSessionNotifications();
    setNextNotificationAt(null);
    const resetConfig: UserConfig = { ...config, hasCompletedOnboarding: false };
    setConfig(resetConfig);
    await saveUserConfig(resetConfig);
  };

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loadingContainer}>
          <Text style={styles.loadingText}>JAW</Text>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // Se ainda não configurou pela primeira vez, exibe o Onboarding guiado
  if (!config.hasCompletedOnboarding) {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
            <StatusBar style="dark" />
            <OnboardingScreen onComplete={handleCompleteOnboarding} />
          </SafeAreaView>
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
          <StatusBar style="dark" />

        {/* Topo Minimalista Global */}
        <View style={styles.topHeader}>
          <Text style={styles.headerBrand}>JAW</Text>
          <View style={[styles.statusBadge, activeSession ? styles.badgeActive : styles.badgeIdle]}>
            <View style={[styles.dot, activeSession ? styles.dotActive : styles.dotIdle]} />
            <Text style={[styles.statusText, activeSession ? styles.statusTextActive : styles.statusTextIdle]}>
              {activeSession ? `Sessão ativa • ${activeSession.intervalMinutes}m` : 'Em espera'}
            </Text>
          </View>
        </View>

        {/* Conteúdo Principal das Abas */}
        <View style={styles.mainContent}>
          {currentTab === 'dashboard' && (
            <DashboardScreen
              config={config}
              activeSession={activeSession}
              sessionLogs={sessionLogs}
              nextNotificationAt={nextNotificationAt}
              hasPermission={hasPermission}
              onOpenSettings={openDeviceSettingsAsync}
              onStartSession={handleStartSession}
              onFinishSession={handleFinishSession}
              onOpenQuickCheck={() => setQuickCheckVisible(true)}
            />
          )}

          {currentTab === 'analytics' && (
            <AnalyticsScreen
              finishedSessions={finishedSessions}
              hourlyMetrics={hourlyMetrics}
              triggerMetrics={triggerMetrics}
              todayPain={todayPain}
              onSavePain={handleSavePain}
            />
          )}

          {currentTab === 'relief' && <ReliefScreen />}

          {currentTab === 'settings' && (
            <SettingsScreen
              config={config}
              hasPermission={hasPermission}
              onOpenDeviceSettings={openDeviceSettingsAsync}
              onUpdateConfig={handleUpdateConfig}
              onClearData={handleClearData}
              onResetOnboarding={handleResetOnboarding}
            />
          )}
        </View>

        {/* Barra de Navegação Inferior Nativa */}
        <BottomTabBar currentTab={currentTab} onSelectTab={setCurrentTab} />

        {/* Modal Instantâneo de Check-in (ao clicar no botão ou na notificação) */}
        <QuickCheckModal
          visible={quickCheckVisible}
          onClose={() => setQuickCheckVisible(false)}
          onSubmitVote={handleSubmitVote}
        />
        </SafeAreaView>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 4,
    color: theme.colors.textPrimary,
  },
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceBorder,
    backgroundColor: theme.colors.background,
  },
  headerBrand: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
    color: theme.colors.textPrimary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
  },
  badgeActive: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  badgeIdle: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.surfaceBorder,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: theme.colors.relaxed,
  },
  dotIdle: {
    backgroundColor: theme.colors.textMuted,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextActive: {
    color: theme.colors.relaxed,
  },
  statusTextIdle: {
    color: theme.colors.textMuted,
  },
  mainContent: {
    flex: 1,
  },
});
