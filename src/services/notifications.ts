import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { UserSettings, JawStatus } from '../types';
import { saveLog } from './storage';

export const JAW_CATEGORY_ID = 'JAW_CHECK_CATEGORY';
export const ACTION_CLENCHING = 'ACTION_CLENCHING';
export const ACTION_RELAXED = 'ACTION_RELAXED';

/**
 * Configuração global do comportamento da notificação quando recebida com app aberto
 */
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
 * Configura categorias interativas (botões de ação na notificação)
 * e canais nativos do Android com prioridade máxima.
 */
export async function configureNotificationsAsync(): Promise<boolean> {
  try {
    // 1. Permissões
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Permissão para notificações não foi concedida.');
      return false;
    }

    // 2. Canal Android (Alta Prioridade, som e vibração)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('jaw_reminders_channel', {
        name: 'Lembretes Jaw (Apertamento)',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#10B981',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: false,
      });
    }

    // 3. Botões de ação rápida na notificação
    await Notifications.setNotificationCategoryAsync(JAW_CATEGORY_ID, [
      {
        identifier: ACTION_CLENCHING,
        buttonTitle: '🦷 Apertando',
        options: {
          opensAppToForeground: false, // Registra em segundo plano sem forçar abrir o app!
        },
      },
      {
        identifier: ACTION_RELAXED,
        buttonTitle: '✨ Relaxado',
        options: {
          opensAppToForeground: false,
        },
      },
    ]);

    return true;
  } catch (error) {
    console.error('Erro ao configurar notificações nativas:', error);
    return false;
  }
}

/**
 * Registra o listener de resposta do usuário às notificações (incluindo os botões de ação)
 */
export function registerNotificationResponseListener(
  onLogRecorded?: (status: JawStatus) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const actionId = response.actionIdentifier;

    if (actionId === ACTION_CLENCHING) {
      await saveLog('clenching', 'notification');
      onLogRecorded?.('clenching');
    } else if (actionId === ACTION_RELAXED) {
      await saveLog('relaxed', 'notification');
      onLogRecorded?.('relaxed');
    }
  });
}

/**
 * Agenda lembretes locais pseudo-aleatórios dentro da janela configurada pelo usuário.
 * Essa estratégia distribui as verificações para que o cérebro não se habitue aos mesmos horários.
 */
export async function scheduleSmartReminders(settings: UserSettings): Promise<number> {
  // 1. Cancela todos os agendamentos anteriores
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!settings.enabled) {
    return 0;
  }

  const { startHour, endHour, frequencyPerDay } = settings;
  const totalHours = Math.max(1, endHour - startHour);
  const intervalMinutes = (totalHours * 60) / Math.max(1, frequencyPerDay);

  let scheduledCount = 0;
  const now = new Date();

  // Planejamos os lembretes para hoje e para amanhã para garantir continuidade offline
  for (let dayOffset = 0; dayOffset <= 1; dayOffset++) {
    for (let i = 0; i < frequencyPerDay; i++) {
      // Base do intervalo
      const baseMinutesFromStart = Math.floor(i * intervalMinutes);
      // Variação pseudo-aleatória de até ±25% para evitar previsibilidade
      const jitter = Math.floor((Math.random() - 0.5) * (intervalMinutes * 0.4));
      const targetTotalMinutes = Math.max(0, Math.min(totalHours * 60 - 5, baseMinutesFromStart + jitter));

      const reminderHour = startHour + Math.floor(targetTotalMinutes / 60);
      const reminderMinute = targetTotalMinutes % 60;

      const triggerDate = new Date();
      triggerDate.setDate(now.getDate() + dayOffset);
      triggerDate.setHours(reminderHour, reminderMinute, 0, 0);

      // Só agenda se a data/hora estiver no futuro
      if (triggerDate.getTime() > now.getTime() + 60000) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Como está sua mandíbula agora? 🦷',
            body: 'Lábios selados • Dentes desencostados • Língua no palato',
            data: { type: 'jaw_check' },
            categoryIdentifier: JAW_CATEGORY_ID,
            sound: settings.soundEnabled,
            priority: Notifications.AndroidNotificationPriority.MAX,
            vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : undefined,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: 'jaw_reminders_channel',
          },
        });
        scheduledCount++;
      }
    }
  }

  return scheduledCount;
}

/**
 * Dispara uma notificação de teste imediata (5 segundos) para o usuário validar
 */
export async function triggerTestNotificationAsync(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Teste do Jaw: Como está sua mandíbula? 🦷',
      body: 'Toque nos botões abaixo sem nem precisar abrir o app:',
      categoryIdentifier: JAW_CATEGORY_ID,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: [0, 250, 150, 250],
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: 'jaw_reminders_channel',
    },
  });
}

/**
 * Retorna as próximas notificações agendadas
 */
export async function getNextScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  return await Notifications.getAllScheduledNotificationsAsync();
}
