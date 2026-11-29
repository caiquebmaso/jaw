import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform, Linking } from 'react-native';
import { UserConfig, JawStatus } from '../types';
import {
  recordCheck,
  getActiveSession,
  getUserConfig,
  isNotificationHandled,
  markNotificationHandled,
} from './storage';

export const JAW_CATEGORY_ID = 'JAW_CHECK_CATEGORY';
export const ACTION_RELAXED = 'STATE_RELAXED';
export const ACTION_TOUCHING = 'STATE_TOUCHING';
export const ACTION_CLENCHING = 'STATE_CLENCHING';
export const BACKGROUND_NOTIFICATION_TASK = 'JAW_BACKGROUND_NOTIFICATION_TASK';

// Define a tarefa de execução em segundo plano para o Android
TaskManager.defineTask(BACKGROUND_NOTIFICATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('Erro na tarefa em background do Jaw:', error);
    return;
  }

  if (data) {
    const payload = data as any;
    const actionId = payload.actionIdentifier;
    const notification = payload.notification;
    const notifId = notification?.request?.identifier || `notif_${notification?.date || Date.now()}`;
    const responseKey = `${notifId}_${actionId}`;

    // 1. SEMPRE dispensa a notificação da barra imediatamente
    try {
      if (notification?.request?.identifier) {
        await Notifications.dismissNotificationAsync(notification.request.identifier);
      } else {
        await Notifications.dismissAllNotificationsAsync();
      }
    } catch (e) {
      console.warn('Erro ao dispensar notificação no background:', e);
    }

    const alreadyHandled = await isNotificationHandled(responseKey);
    if (alreadyHandled) return;
    await markNotificationHandled(responseKey);

    // 2. Se for clique em botão de ação clínica, registra o voto direto no banco
    let votedStatus: JawStatus | null = null;
    if (actionId === ACTION_RELAXED) votedStatus = 'relaxed';
    else if (actionId === ACTION_TOUCHING) votedStatus = 'touching';
    else if (actionId === ACTION_CLENCHING) votedStatus = 'clenching';

    if (votedStatus) {
      await recordCheck(votedStatus, 'notification_action');
      const active = await getActiveSession();
      const config = await getUserConfig();
      if (active) {
        await scheduleNextSessionNotification(active.intervalMinutes, config);
      }
    }
  }
});

// Registra a task em segundo plano no escopo do módulo
Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch((err) => {
  console.warn('Erro ao registrar JAW_BACKGROUND_NOTIFICATION_TASK:', err);
});

try {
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
} catch (e) {
  console.warn('Erro ao inicializar setNotificationHandler:', e);
}

export async function checkNotificationPermissionAsync(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function requestNotificationPermissionAsync(): Promise<boolean> {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function openDeviceSettingsAsync(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (err) {
    console.error('Erro ao abrir configurações:', err);
  }
}

/**
 * Configura canal Android e categoria com os 3 botões clínicos (funciona em builds nativos / APK)
 */
export async function configureNotificationsAsync(): Promise<boolean> {
  try {
    const isGranted = await requestNotificationPermissionAsync();

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('jaw_clinical_channel', {
        name: 'Monitoramento Jaw',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 220, 140, 220],
        lightColor: '#059669',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }

    await Notifications.setNotificationCategoryAsync(JAW_CATEGORY_ID, [
      {
        identifier: ACTION_RELAXED,
        buttonTitle: 'Afastados',
        options: { opensAppToForeground: false },
      },
      {
        identifier: ACTION_TOUCHING,
        buttonTitle: 'Encostados',
        options: { opensAppToForeground: false },
      },
      {
        identifier: ACTION_CLENCHING,
        buttonTitle: 'Apertando',
        options: { opensAppToForeground: false },
      },
    ]);

    return isGranted;
  } catch (err) {
    console.error('Erro ao configurar notificações:', err);
    return false;
  }
}

/**
 * Agenda a próxima notificação da sessão (com variação sutil opcional)
 */
export async function scheduleNextSessionNotification(
  intervalMinutes: number,
  config: UserConfig
): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  let baseSeconds = Math.max(10, intervalMinutes * 60);
  if (config.smartJitter && intervalMinutes >= 5) {
    const variation = baseSeconds * 0.2; // +- 20%
    baseSeconds = Math.round(baseSeconds + (Math.random() - 0.5) * 2 * variation);
  }

  const nextTarget = Date.now() + baseSeconds * 1000;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Check de Mandíbula',
      body: 'Seus dentes estão afastados agora? Toque para registrar em 1 segundo.',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: config.soundEnabled,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: config.vibrationEnabled ? [0, 220, 140, 220] : undefined,
      data: { type: 'jaw_check_prompt' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: baseSeconds,
      channelId: 'jaw_clinical_channel',
    },
  });

  return nextTarget;
}

export async function triggerImmediateTestNotification(config: UserConfig): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Teste do Jaw: Check de Mandíbula',
      body: 'Toque na notificação para abrir o check-in instantâneo (ou use os botões no APK nativo).',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: config.soundEnabled,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: config.vibrationEnabled ? [0, 220, 140, 220] : undefined,
      data: { type: 'jaw_check_prompt' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: 'jaw_clinical_channel',
    },
  });
}

export async function cancelAllSessionNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Ouve tanto cliques diretos nos botões de ação (APK nativo)
 * quanto o toque simples na notificação (abrindo o Check-in Modal rápido)
 */
export function registerNotificationListener(
  onActionVote: (status: JawStatus) => void,
  onNotificationTap: () => void,
  config: UserConfig
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const actionId = response.actionIdentifier;
    const notifId = response.notification?.request?.identifier || `notif_${response.notification?.date || Date.now()}`;
    const responseKey = `${notifId}_${actionId}`;

    // SEMPRE dispensa a notificação da barra imediatamente
    try {
      if (response.notification?.request?.identifier) {
        await Notifications.dismissNotificationAsync(response.notification.request.identifier);
      }
      await Notifications.dismissAllNotificationsAsync();
    } catch (e) {
      console.warn('Erro ao dispensar notificação no listener:', e);
    }

    const alreadyHandled = await isNotificationHandled(responseKey);
    if (alreadyHandled) return;
    await markNotificationHandled(responseKey);

    let votedStatus: JawStatus | null = null;
    if (actionId === ACTION_RELAXED) votedStatus = 'relaxed';
    else if (actionId === ACTION_TOUCHING) votedStatus = 'touching';
    else if (actionId === ACTION_CLENCHING) votedStatus = 'clenching';

    if (votedStatus) {
      await recordCheck(votedStatus, 'notification_action');
      const active = await getActiveSession();
      if (active) {
        await scheduleNextSessionNotification(active.intervalMinutes, config);
      }
      onActionVote(votedStatus);
    } else if (actionId === Notifications.DEFAULT_ACTION_IDENTIFIER) {
      // Usuário tocou no corpo da notificação: abre o Check-in Rápido na hora
      onNotificationTap();
    }
  });
}
