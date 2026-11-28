import AsyncStorage from '@react-native-async-storage/async-storage';
import { JawLog, UserSettings, SessionState, DaySummary, JawStatus, LogSource } from '../types';

const STORAGE_KEY_LOGS = '@jaw_logs_v2';
const STORAGE_KEY_SETTINGS = '@jaw_settings_v2';
const STORAGE_KEY_SESSION = '@jaw_session_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  intervalMinutes: 30, // 30 minutos por padrão
  soundEnabled: true,
  vibrationEnabled: true,
};

export const DEFAULT_SESSION: SessionState = {
  isActive: false,
  startedAt: null,
  nextNotificationAt: null,
  lastLogAt: null,
  lastLogStatus: null,
  intervalMinutes: 30,
};

export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTimeKey(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export async function getSettings(): Promise<UserSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Erro ao salvar configurações:', error);
  }
}

export async function getSessionState(): Promise<SessionState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SESSION);
    if (!raw) return DEFAULT_SESSION;
    return { ...DEFAULT_SESSION, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SESSION;
  }
}

export async function saveSessionState(state: SessionState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(state));
  } catch (error) {
    console.error('Erro ao salvar estado da sessão:', error);
  }
}

export async function getAllLogs(): Promise<JawLog[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_LOGS);
    if (!raw) return [];
    return JSON.parse(raw) as JawLog[];
  } catch {
    return [];
  }
}

export async function getTodayLogs(): Promise<JawLog[]> {
  const todayKey = formatDateKey();
  const all = await getAllLogs();
  return all.filter((l) => l.date === todayKey);
}

/**
 * Salva um novo registro com proteção contra spam (mínimo de 60s entre cliques acidentais)
 */
export async function saveLog(
  status: JawStatus,
  source: LogSource = 'app_manual'
): Promise<{ success: boolean; reason?: string; log?: JawLog }> {
  const now = new Date();
  const currentTimestamp = now.getTime();

  // Verifica cooldown de segurança contra cliques múltiplos seguidos
  const session = await getSessionState();
  if (session.lastLogAt && currentTimestamp - session.lastLogAt < 45 * 1000) {
    // Menos de 45 segundos do último registro: ignora clique repetido
    return { success: false, reason: 'Aguarde o próximo ciclo para responder novamente.' };
  }

  const newLog: JawLog = {
    id: `log_${currentTimestamp}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: currentTimestamp,
    date: formatDateKey(now),
    time: formatTimeKey(now),
    hour: now.getHours(),
    status,
    source,
  };

  try {
    const existing = await getAllLogs();
    await AsyncStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify([newLog, ...existing]));

    // Atualiza estado da sessão com o último registro feito
    await saveSessionState({
      ...session,
      lastLogAt: currentTimestamp,
      lastLogStatus: status,
    });

    return { success: true, log: newLog };
  } catch (error) {
    console.error('Erro ao gravar log:', error);
    return { success: false, reason: 'Erro interno de armazenamento' };
  }
}

export async function clearAllLogs(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY_LOGS);
}

export function calculateDaySummary(logs: JawLog[], dateKey: string): DaySummary {
  const dayLogs = logs.filter((l) => l.date === dateKey);
  const total = dayLogs.length;

  if (total === 0) {
    return {
      date: dateKey,
      total: 0,
      relaxedCount: 0,
      clenchingCount: 0,
      relaxedPercentage: 0,
      clenchingPercentage: 0,
      peakHour: null,
    };
  }

  const relaxedCount = dayLogs.filter((l) => l.status === 'relaxed').length;
  const clenchingCount = dayLogs.filter((l) => l.status === 'clenching').length;

  const hourCounts: Record<number, number> = {};
  dayLogs
    .filter((l) => l.status === 'clenching')
    .forEach((l) => {
      hourCounts[l.hour] = (hourCounts[l.hour] || 0) + 1;
    });

  let peakHour: number | null = null;
  let maxCount = 0;
  for (const [hourStr, count] of Object.entries(hourCounts)) {
    if (count > maxCount) {
      maxCount = count;
      peakHour = Number(hourStr);
    }
  }

  return {
    date: dateKey,
    total,
    relaxedCount,
    clenchingCount,
    relaxedPercentage: Math.round((relaxedCount / total) * 100),
    clenchingPercentage: Math.round((clenchingCount / total) * 100),
    peakHour,
  };
}

export async function getRecentSummaries(days: number = 7): Promise<DaySummary[]> {
  const allLogs = await getAllLogs();
  const summaries: DaySummary[] = [];

  for (let i = 0; i < days; i++) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - i);
    const key = formatDateKey(targetDate);
    summaries.push(calculateDaySummary(allLogs, key));
  }

  return summaries;
}
