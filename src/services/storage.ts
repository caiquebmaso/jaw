import AsyncStorage from '@react-native-async-storage/async-storage';
import { JawLog, UserSettings, DaySummary, HourlyDistribution, JawStatus, LogSource } from '../types';

const STORAGE_KEY_LOGS = '@jaw_logs_v1';
const STORAGE_KEY_SETTINGS = '@jaw_settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  enabled: true,
  startHour: 8,
  endHour: 20,
  frequencyPerDay: 8,
  soundEnabled: true,
  vibrationEnabled: true,
  autoReliefGuide: true,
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

/**
 * Salva um novo registro de estado mandibular
 */
export async function saveLog(status: JawStatus, source: LogSource = 'app_manual'): Promise<JawLog> {
  const now = new Date();
  const newLog: JawLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: now.getTime(),
    date: formatDateKey(now),
    time: formatTimeKey(now),
    hour: now.getHours(),
    status,
    source,
  };

  try {
    const existing = await getAllLogs();
    const updated = [newLog, ...existing];
    await AsyncStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(updated));
    return newLog;
  } catch (error) {
    console.error('Erro ao salvar log no AsyncStorage:', error);
    return newLog;
  }
}

/**
 * Retorna todos os registros armazenados
 */
export async function getAllLogs(): Promise<JawLog[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_LOGS);
    if (!raw) return [];
    return JSON.parse(raw) as JawLog[];
  } catch (error) {
    console.error('Erro ao ler logs do AsyncStorage:', error);
    return [];
  }
}

/**
 * Retorna os logs do dia atual
 */
export async function getTodayLogs(): Promise<JawLog[]> {
  const todayKey = formatDateKey();
  const all = await getAllLogs();
  return all.filter((l) => l.date === todayKey);
}

/**
 * Limpa todos os logs (para testes ou reset pelo usuário)
 */
export async function clearAllLogs(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY_LOGS);
}

/**
 * Salva configurações do usuário
 */
export async function saveSettings(settings: UserSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Erro ao salvar settings no AsyncStorage:', error);
  }
}

/**
 * Lê as configurações salvas ou retorna as padrões
 */
export async function getSettings(): Promise<UserSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (error) {
    console.error('Erro ao ler settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Calcula o resumo do dia
 */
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

  // Encontra a hora de pico de aperto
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

/**
 * Retorna os resumos dos últimos N dias (padrão 7 dias)
 */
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

/**
 * Distribuição por faixa de horários (para mapa de tensão)
 */
export async function getHourlyDistribution(daysBack: number = 7): Promise<HourlyDistribution[]> {
  const allLogs = await getAllLogs();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysBack);
  const cutoffTime = cutoff.getTime();

  const recent = allLogs.filter((l) => l.timestamp >= cutoffTime);
  const distribution: HourlyDistribution[] = [];

  for (let h = 0; h < 24; h++) {
    const hourLogs = recent.filter((l) => l.hour === h);
    distribution.push({
      hour: h,
      clenching: hourLogs.filter((l) => l.status === 'clenching').length,
      relaxed: hourLogs.filter((l) => l.status === 'relaxed').length,
    });
  }

  return distribution;
}
