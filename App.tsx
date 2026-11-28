import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, SafeAreaView, View, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { theme } from './src/constants/theme';
import { UserSettings, DaySummary, JawLog, JawStatus } from './src/types';
import {
  getSettings,
  saveSettings,
  saveLog,
  getTodayLogs,
  getRecentSummaries,
  calculateDaySummary,
  clearAllLogs,
  DEFAULT_SETTINGS,
} from './src/services/storage';
import {
  configureNotificationsAsync,
  registerNotificationResponseListener,
  scheduleSmartReminders,
} from './src/services/notifications';

import { Header, TabType } from './src/components/Header';
import { HomeScreen } from './src/screens/HomeScreen';
import { ReportScreen } from './src/screens/ReportScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ReliefGuideModal } from './src/components/ReliefGuideModal';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [todayLogs, setTodayLogs] = useState<JawLog[]>([]);
  const [todaySummary, setTodaySummary] = useState<DaySummary>({
    date: '',
    total: 0,
    relaxedCount: 0,
    clenchingCount: 0,
    relaxedPercentage: 0,
    clenchingPercentage: 0,
    peakHour: null,
  });
  const [recentSummaries, setRecentSummaries] = useState<DaySummary[]>([]);
  const [reliefModalVisible, setReliefModalVisible] = useState(false);

  // Recarrega todos os dados do banco local
  const refreshData = useCallback(async () => {
    try {
      const logs = await getTodayLogs();
      const loadedSettings = await getSettings();
      const summaries = await getRecentSummaries(7);

      setSettings(loadedSettings);
      setTodayLogs(logs);
      setTodaySummary(calculateDaySummary(logs, new Date().toISOString().split('T')[0]));
      setRecentSummaries(summaries);
    } catch (error) {
      console.error('Erro ao atualizar dados:', error);
    }
  }, []);

  // Inicialização do App e das Notificações
  useEffect(() => {
    let subscription: { remove: () => void } | null = null;

    async function init() {
      // 1. Configura canais Android e categorias interativas
      const hasPermission = await configureNotificationsAsync();

      // 2. Carrega configurações salvas
      const initialSettings = await getSettings();
      setSettings(initialSettings);

      // 3. Se tiver permissão e estiver ativado, agenda os lembretes pseudo-aleatórios
      if (hasPermission && initialSettings.enabled) {
        await scheduleSmartReminders(initialSettings);
      }

      // 4. Carrega dados iniciais da tela
      await refreshData();

      // 5. Escuta toques nos botões da notificação nativa
      subscription = registerNotificationResponseListener((_recordedStatus) => {
        refreshData();
      });
    }

    init();

    return () => {
      subscription?.remove();
    };
  }, [refreshData]);

  // Registro de status ao tocar nos botões da Home
  const handleRecord = async (status: JawStatus) => {
    await saveLog(status, 'app_manual');
    await refreshData();

    if (status === 'clenching' && settings.autoReliefGuide) {
      setReliefModalVisible(true);
    }
  };

  // Atualização de configurações pelo usuário
  const handleUpdateSettings = async (newSettings: UserSettings) => {
    setSettings(newSettings);
    await saveSettings(newSettings);
    await scheduleSmartReminders(newSettings);
  };

  // Limpeza de histórico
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
          isMonitoring={settings.enabled}
        />

        {currentTab === 'home' && (
          <HomeScreen
            onRecord={handleRecord}
            todaySummary={todaySummary}
            recentLogs={todayLogs}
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

        <ReliefGuideModal
          visible={reliefModalVisible}
          onClose={() => setReliefModalVisible(false)}
        />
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
