import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, SafeAreaView, View, Platform, StatusBar as RNStatusBar, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { theme } from './src/constants/theme';
import { UserSettings, MonitoringSession, DaySummary, JawStatus } from './src/types';
import {
  getSettings,
  saveSettings,
  getActiveSession,
  startNewSession,
  recordVoteInActiveSession,
  finishActiveSession,
  getAllFinishedSessions,
  clearAllData,
  getDaySummary,
  DEFAULT_SETTINGS,
  formatDateKey,
} from './src/services/storage';
import {
  configureNotificationsAsync,
  checkNotificationPermissionAsync,
  openDeviceSettingsAsync,
  scheduleNextSessionNotification,
  cancelAllSessionNotifications,
  registerNotificationResponseListener,
} from './src/services/notifications';

import { Header, TabType } from './src/components/Header';
import { HomeScreen } from './src/screens/HomeScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [hasPermission, setHasPermission] = useState<boolean>(true);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [activeSession, setActiveSession] = useState<MonitoringSession | null>(null);
  const [finishedSessions, setFinishedSessions] = useState<MonitoringSession[]>([]);
  const [nextNotificationAt, setNextNotificationAt] = useState<number | null>(null);
  const [todaySummary, setTodaySummary] = useState<DaySummary>({
    date: formatDateKey(),
    total: 0,
    relaxedCount: 0,
    clenchingCount: 0,
    relaxedPercentage: 0,
    clenchingPercentage: 0,
    peakHour: null,
  });

  const refreshData = useCallback(async () => {
    try {
      const currentActive = await getActiveSession();
      const finished = await getAllFinishedSessions();
      const summary = await getDaySummary();
      const loadedSettings = await getSettings();

      setActiveSession(currentActive);
      setFinishedSessions(finished);
      setTodaySummary(summary);
      setSettings(loadedSettings);
    } catch (err) {
      console.error('Erro ao sincronizar dados locais:', err);
    }
  }, []);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;

    async function checkPermission() {
      const granted = await checkNotificationPermissionAsync();
      setHasPermission(granted);
      return granted;
    }

    async function init() {
      const isGranted = await configureNotificationsAsync();
      setHasPermission(isGranted);
      await refreshData();

      const currentSettings = await getSettings();
      subscription = registerNotificationResponseListener((_status, _session) => {
        refreshData();
      }, currentSettings);
    }

    init();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkPermission();
        refreshData();
      }
    });

    return () => {
      subscription?.remove();
      appStateSub.remove();
    };
  }, [refreshData]);

  // Inicia uma NOVA sessão isolada com placar zerado
  const handleStartSession = async (intervalMinutes: number, plannedHours: number | null) => {
    const newSession = await startNewSession(intervalMinutes, plannedHours);
    setActiveSession(newSession);

    const nextTime = await scheduleNextSessionNotification(intervalMinutes, settings);
    setNextNotificationAt(nextTime);

    await refreshData();
  };

  // Encerra a sessão ativa e salva no histórico
  const handleFinishSession = async () => {
    await cancelAllSessionNotifications();
    setNextNotificationAt(null);
    await finishActiveSession();
    await refreshData();
  };

  // Voto efetuado na tela do app
  const handleRecordStatus = async (status: JawStatus) => {
    await recordVoteInActiveSession(status, 'app_manual');

    // Se estiver em sessão ativa, agenda a próxima notificação do ciclo
    if (activeSession) {
      const nextTime = await scheduleNextSessionNotification(activeSession.intervalMinutes, settings);
      setNextNotificationAt(nextTime);
    }

    await refreshData();
  };

  const handleUpdateSettings = async (newSettings: UserSettings) => {
    setSettings(newSettings);
    await saveSettings(newSettings);
  };

  const handleClearData = async () => {
    await cancelAllSessionNotifications();
    setActiveSession(null);
    setNextNotificationAt(null);
    await clearAllData();
    await refreshData();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <Header
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isActive={activeSession !== null}
          intervalMinutes={activeSession ? activeSession.intervalMinutes : settings.defaultIntervalMinutes}
        />

        {currentTab === 'home' && (
          <HomeScreen
            activeSession={activeSession}
            nextNotificationAt={nextNotificationAt}
            hasPermission={hasPermission}
            onOpenSettings={openDeviceSettingsAsync}
            onStartSession={handleStartSession}
            onFinishSession={handleFinishSession}
            onRecordStatus={handleRecordStatus}
          />
        )}

        {currentTab === 'report' && (
          <ReportScreen
            finishedSessions={finishedSessions}
            todaySummary={todaySummary}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsScreen
            settings={settings}
            hasPermission={hasPermission}
            onOpenSettings={openDeviceSettingsAsync}
            onUpdateSettings={handleUpdateSettings}
            onClearData={handleClearData}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
