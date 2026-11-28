import * as Notifications from 'expo-notifications';
import { Platform, Linking } from 'react-native';
import { UserSettings, MonitoringSession, JawStatus } from '../types';
import {
  recordVoteInActiveSession,
  getActiveSession,
} from './storage';

export const JAW_CATEGORY_ID = 'JAW_VOTE_CATEGORY';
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

export async function checkNotificationPermissionAsync(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Erro ao verificar permissão:', error);
    return false;
  }
}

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

export async function openDeviceSettingsAsync(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (error) {
    console.error('Erro ao abrir configurações:', error);
  }
}

export async function configureNotificationsAsync(): Promise<boolean> {
  try {
    const isGranted = await requestNotificationPermissionAsync();

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('jaw_session_channel', {
        name: 'Lembretes de Sessão (Jaw)',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#059669',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: false,
      });
    }

    // Configuração dos botões interativos na notificação
    await Notifications.setNotificationCategoryAsync(JAW_CATEGORY_ID, [
      {
        identifier: ACTION_CLENCHING,
        buttonTitle: '🦷 Apertando',
        options: {
          opensAppToForeground: false, // Vota sem abrir o app
        },
      },
      {
        identifier: ACTION_RELAXED,
        buttonTitle: '✨ Desencostado',
        options: {
          opensAppToForeground: false, // Vota sem abrir o app
        },
      },
    ]);

    return isGranted;
  } catch (error) {
    console.error('Erro ao configurar canal de notificações:', error);
    return false;
  }
}

/**
 * Agenda a próxima notificação da sessão
 */
export async function scheduleNextSessionNotification(
  intervalMinutes: number,
  settings: UserSettings
): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const seconds = Math.max(10, intervalMinutes * 60);
  const nextTarget = Date.now() + seconds * 1000;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Como está sua mandíbula agora?',
      body: 'Toque abaixo sem abrir o app: [Apertando] ou [Desencostado]',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: settings.soundEnabled,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : undefined,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: 'jaw_session_channel',
    },
  });

  return nextTarget;
}

/**
 * Cancela todos os alertas ao pausar/encerrar a sessão
 */
export async function cancelAllSessionNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Registra o ouvinte para respostas diretas no banner da notificação
 */
export function registerNotificationResponseListener(
  onVoteRecorded?: (status: JawStatus, session: MonitoringSession | null) => void,
  settings?: UserSettings
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const actionId = response.actionIdentifier;
    let status: JawStatus | null = null;

    if (actionId === ACTION_CLENCHING) {
      status = 'clenching';
    } else if (actionId === ACTION_RELAXED) {
      status = 'relaxed';
    }

    if (status) {
      const result = await recordVoteInActiveSession(status, 'notification');
      const active = await getActiveSession();

      // Se a sessão ainda estiver ativa, agenda o próximo alerta do ciclo
      if (active && settings) {
        await scheduleNextSessionNotification(active.intervalMinutes, settings);
      }

      onVoteRecorded?.(status, result.session);
    }
  });
}
