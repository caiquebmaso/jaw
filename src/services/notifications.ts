import * as Notifications from 'expo-notifications';
import { Platform, Linking } from 'react-native';
import { UserSettings, SessionState, JawStatus } from '../types';
import { saveLog, saveSessionState, getSessionState } from './storage';

export const JAW_CATEGORY_ID = 'JAW_INTERVAL_CHECK';
export const ACTION_CLENCHING = 'ACTION_CLENCHING';
export const ACTION_RELAXED = 'ACTION_RELAXED';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.MAX,
  }),
});

/**
 * Verifica o status atual da permissão de notificação no aparelho
 */
export async function checkNotificationPermissionAsync(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Erro ao verificar permissões:', error);
    return false;
  }
}

/**
 * Tenta solicitar a permissão ou retorna se já foi concedida
 */
export async function requestNotificationPermissionAsync(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Erro ao solicitar permissões:', error);
    return false;
  }
}

/**
 * Abre diretamente a tela de permissões do app nas configurações do Android/iOS
 */
export async function openDeviceSettingsAsync(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (error) {
    console.error('Erro ao abrir configurações do aparelho:', error);
  }
}

export async function configureNotificationsAsync(): Promise<boolean> {
  try {
    const isGranted = await requestNotificationPermissionAsync();

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('jaw_interval_channel', {
        name: 'Lembretes de Intervalo (Jaw)',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#059669',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }

    await Notifications.setNotificationCategoryAsync(JAW_CATEGORY_ID, [
      {
        identifier: ACTION_CLENCHING,
        buttonTitle: 'Apertando',
        options: { opensAppToForeground: false },
      },
      {
        identifier: ACTION_RELAXED,
        buttonTitle: 'Desencostado',
        options: { opensAppToForeground: false },
      },
    ]);

    return isGranted;
  } catch (error) {
    console.error('Erro ao configurar canal de notificações:', error);
    return false;
  }
}

/**
 * Inicia a sessão de monitoramento no intervalo escolhido (em minutos)
 */
export async function startMonitoringSession(
  intervalMinutes: number,
  settings: UserSettings
): Promise<SessionState> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  const nextTarget = now + intervalMinutes * 60 * 1000;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Verificação da Mandíbula',
      body: 'Lábios selados • Dentes afastados. Você está apertando agora?',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: settings.soundEnabled,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : undefined,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(10, intervalMinutes * 60),
      channelId: 'jaw_interval_channel',
    },
  });

  const newState: SessionState = {
    isActive: true,
    startedAt: now,
    nextNotificationAt: nextTarget,
    lastLogAt: null,
    lastLogStatus: null,
    intervalMinutes,
  };

  await saveSessionState(newState);
  return newState;
}

/**
 * Pausa ou encerra o monitoramento
 */
export async function stopMonitoringSession(): Promise<SessionState> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const current = await getSessionState();
  const stoppedState: SessionState = {
    ...current,
    isActive: false,
    nextNotificationAt: null,
  };

  await saveSessionState(stoppedState);
  return stoppedState;
}

/**
 * Reagenda o próximo ciclo após uma resposta registrada
 */
export async function scheduleNextCycle(settings: UserSettings): Promise<SessionState> {
  const current = await getSessionState();
  if (!current.isActive) return current;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const intervalMinutes = current.intervalMinutes || settings.intervalMinutes || 30;
  const now = Date.now();
  const nextTarget = now + intervalMinutes * 60 * 1000;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Verificação da Mandíbula',
      body: 'Lábios selados • Dentes afastados. Você está apertando agora?',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: settings.soundEnabled,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : undefined,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(10, intervalMinutes * 60),
      channelId: 'jaw_interval_channel',
    },
  });

  const updated: SessionState = {
    ...current,
    nextNotificationAt: nextTarget,
  };

  await saveSessionState(updated);
  return updated;
}

/**
 * Escuta respostas vindas da notificação
 */
export function registerNotificationResponseListener(
  onLogRecorded?: (status: JawStatus) => void,
  settings?: UserSettings
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const actionId = response.actionIdentifier;

    if (actionId === ACTION_CLENCHING) {
      await saveLog('clenching', 'notification');
      if (settings) await scheduleNextCycle(settings);
      onLogRecorded?.('clenching');
    } else if (actionId === ACTION_RELAXED) {
      await saveLog('relaxed', 'notification');
      if (settings) await scheduleNextCycle(settings);
      onLogRecorded?.('relaxed');
    }
  });
}
