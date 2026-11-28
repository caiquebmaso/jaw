import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, SafeAreaView, View, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { theme } from './src/constants/theme';
import { UserSettings, SessionState, DaySummary, JawStatus } from './src/types';
import {
  getSettings,
  saveSettings,
  getSessionState,
  saveLog,
  getTodayLogs,
  getRecentSummaries,
  calculateDaySummary,
  clearAllLogs,
  DEFAULT_SETTINGS,
  DEFAULT_SESSION,
  formatDateKey,
} from './src/services/storage';
import {
  configureNotificationsAsync,
  registerNotificationResponseListener,
  startMonitoringSession,
  stopMonitoringSession,
  scheduleNextCycle,
} from './src/services/notifications';

import { Header, TabType } from './src/components/Header';
import { HomeScreen } from './src/screens/HomeScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [session, setSession] = useState<SessionState>(DEFAULT_SESSION);
  const [todaySummary, setTodaySummary] = useState<DaySummary>({
    date: formatDateKey(),
    total: 0,
    relaxedCount: 0,
    clenchingCount: 0,
    relaxedPercentage: 0,
    clenchingPercentage: 0,
    peakHour: null,
  });
  const [recentSummaries, setRecentSummaries] = useState<DaySummary[]>([]);

  const refreshData = useCallback(async () => {
    try {
      const logs = await getTodayLogs();
      const currentSettings = await getSettings();
      const currentSession = await getSessionState();
      const summaries = await getRecentSummaries(7);

      setSettings(currentSettings);
      setSession(currentSession);
      setTodaySummary(calculateDaySummary(logs, formatDateKey()));
      setRecentSummaries(summaries);
    } catch (err) {
      console.error('Erro ao sincronizar dados locais:', err);
    }
  }, []);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;

    async function init() {
      await configureNotificationsAsync();
      await refreshData();

      const currentSettings = await getSettings();
      subscription = registerNotificationResponseListener(() => {
        refreshData();
      }, currentSettings);
    }

    init();

    return () => {
      subscription?.remove();
    };
  }, [refreshData]);

  const handleStartSession = async (intervalMinutes: number) => {
    const updatedSettings = { ...settings, intervalMinutes };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);

    const newSession = await startMonitoringSession(intervalMinutes, updatedSettings);
    setSession(newSession);
    await refreshData();
  };

  const handleStopSession = async () => {
    const stopped = await stopMonitoringSession();
    setSession(stopped);
    await refreshData();
  };

  const handleRecordStatus = async (status: JawStatus) => {
    const result = await saveLog(status, 'app_manual');
    if (result.success && session.isActive) {
      await scheduleNextCycle(settings);
    }
    await refreshData();
  };

  const handleUpdateSettings = async (newSettings: UserSettings) => {
    setSettings(newSettings);
    await saveSettings(newSettings);
  };

  const handleClearData = async () => {
    await clearAllLogs();
    await refreshData();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        <Header
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isActive={session.isActive}
          intervalMinutes={session.intervalMinutes}
        />

        {currentTab === 'home' && (
          <HomeScreen
            session={session}
            todaySummary={todaySummary}
            onStartSession={handleStartSession}
            onStopSession={handleStopSession}
            onRecordStatus={handleRecordStatus}
          />
        )}

        {currentTab === 'report' && (
          <ReportScreen
            todaySummary={todaySummary}
            recentSummaries={recentSummaries}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsScreen
            settings={settings}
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
