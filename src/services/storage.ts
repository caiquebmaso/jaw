import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  JawLog,
  MonitoringSession,
  UserConfig,
  PainCheck,
  JawStatus,
  JawTrigger,
  LogSource,
  HourlyMetric,
  TriggerMetric,
} from '../types';
import { TRIGGER_LABELS } from '../constants/theme';

const KEY_CONFIG = '@jaw_config_v4';
const KEY_ACTIVE_SESSION = '@jaw_active_session_v4';
const KEY_FINISHED_SESSIONS = '@jaw_finished_sessions_v4';
const KEY_LOGS = '@jaw_logs_v4';
const KEY_PAIN = '@jaw_pain_v4';
const KEY_HANDLED_NOTIFICATIONS = '@jaw_handled_notifications_v1';

export const DEFAULT_CONFIG: UserConfig = {
  hasCompletedOnboarding: false,
  defaultIntervalMinutes: 30,
  activeWindowStart: 8,
  activeWindowEnd: 20,
  smartJitter: false,
  soundEnabled: true,
  vibrationEnabled: true,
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
 * Calcula o Jaw Score (0 a 100) ponderando:
 * - Relaxado: 100 pts
 * - Encostado leve: 45 pts
 * - Apertando forte: 0 pts
 */
export function computeJawScore(
  relaxed: number,
  touching: number,
  clenching: number
): number {
  const total = relaxed + touching + clenching;
  if (total === 0) return 100;
  const points = relaxed * 100 + touching * 45 + clenching * 0;
  return Math.round(points / total);
}

export async function getUserConfig(): Promise<UserConfig> {
  try {
    const raw = await AsyncStorage.getItem(KEY_CONFIG);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function saveUserConfig(config: UserConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_CONFIG, JSON.stringify(config));
  } catch (err) {
    console.error('Erro ao salvar config:', err);
  }
}

export async function getActiveSession(): Promise<MonitoringSession | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_ACTIVE_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as MonitoringSession;
  } catch {
    return null;
  }
}

export async function startNewSession(
  intervalMinutes: number,
  plannedHours: number | null,
  smartJitter: boolean,
  customName?: string
): Promise<MonitoringSession> {
  const now = new Date();
  const finished = await getFinishedSessions();
  const nextNumber = finished.length + 1;

  const session: MonitoringSession = {
    id: `sess_${now.getTime()}_${Math.random().toString(36).substring(2, 6)}`,
    name: customName || `Sessão #${nextNumber}`,
    date: formatDateKey(now),
    startedAt: now.getTime(),
    endedAt: null,
    intervalMinutes,
    plannedHours,
    smartJitter,
    totalChecks: 0,
    relaxedCount: 0,
    touchingCount: 0,
    clenchingCount: 0,
    jawScore: 100,
  };

  await AsyncStorage.setItem(KEY_ACTIVE_SESSION, JSON.stringify(session));
  return session;
}

export async function recordCheck(
  status: JawStatus,
  source: LogSource,
  trigger?: JawTrigger
): Promise<{ log: JawLog; updatedSession: MonitoringSession | null }> {
  const activeSession = await getActiveSession();
  const now = new Date();
  const nowMs = now.getTime();

  const log: JawLog = {
    id: `log_${nowMs}_${Math.random().toString(36).substring(2, 6)}`,
    sessionId: activeSession?.id,
    timestamp: nowMs,
    date: formatDateKey(now),
    time: formatTimeKey(now),
    hour: now.getHours(),
    status,
    trigger,
    source,
  };

  const rawLogs = await AsyncStorage.getItem(KEY_LOGS);
  const allLogs: JawLog[] = rawLogs ? JSON.parse(rawLogs) : [];
  await AsyncStorage.setItem(KEY_LOGS, JSON.stringify([log, ...allLogs]));

  let updatedSession: MonitoringSession | null = null;
  if (activeSession) {
    const relaxed = activeSession.relaxedCount + (status === 'relaxed' ? 1 : 0);
    const touching = activeSession.touchingCount + (status === 'touching' ? 1 : 0);
    const clenching = activeSession.clenchingCount + (status === 'clenching' ? 1 : 0);
    const total = relaxed + touching + clenching;

    updatedSession = {
      ...activeSession,
      totalChecks: total,
      relaxedCount: relaxed,
      touchingCount: touching,
      clenchingCount: clenching,
      jawScore: computeJawScore(relaxed, touching, clenching),
    };

    await AsyncStorage.setItem(KEY_ACTIVE_SESSION, JSON.stringify(updatedSession));
  }

  return { log, updatedSession };
}

export async function attachTriggerToLastLog(trigger: JawTrigger): Promise<void> {
  try {
    const rawLogs = await AsyncStorage.getItem(KEY_LOGS);
    if (!rawLogs) return;
    const allLogs: JawLog[] = JSON.parse(rawLogs);
    if (allLogs.length > 0) {
      allLogs[0].trigger = trigger;
      await AsyncStorage.setItem(KEY_LOGS, JSON.stringify(allLogs));
    }
  } catch (err) {
    console.error('Erro ao atualizar gatilho do último log:', err);
  }
}

export async function finishActiveSession(): Promise<MonitoringSession | null> {
  const active = await getActiveSession();
  if (!active) return null;

  const finished: MonitoringSession = {
    ...active,
    endedAt: Date.now(),
  };

  const existing = await getFinishedSessions();
  await AsyncStorage.setItem(KEY_FINISHED_SESSIONS, JSON.stringify([finished, ...existing]));
  await AsyncStorage.removeItem(KEY_ACTIVE_SESSION);
  return finished;
}

export async function getFinishedSessions(): Promise<MonitoringSession[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_FINISHED_SESSIONS);
    if (!raw) return [];
    return JSON.parse(raw) as MonitoringSession[];
  } catch {
    return [];
  }
}

export async function getAllLogs(): Promise<JawLog[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_LOGS);
    if (!raw) return [];
    return JSON.parse(raw) as JawLog[];
  } catch {
    return [];
  }
}

export async function getSessionLogs(sessionId: string): Promise<JawLog[]> {
  const all = await getAllLogs();
  return all.filter((l) => l.sessionId === sessionId);
}

export async function getTodayLogs(): Promise<JawLog[]> {
  const today = formatDateKey();
  const all = await getAllLogs();
  return all.filter((l) => l.date === today);
}

/**
 * Métricas horárias para o gráfico SVG de tensão ao longo do dia
 */
export async function getHourlyMetrics(daysBack: number = 7): Promise<HourlyMetric[]> {
  const all = await getAllLogs();
  const cutoff = Date.now() - daysBack * 24 * 60 * 60 * 1000;
  const recent = all.filter((l) => l.timestamp >= cutoff);

  const metrics: HourlyMetric[] = [];
  for (let h = 7; h <= 22; h++) {
    const hLogs = recent.filter((l) => l.hour === h);
    const relaxed = hLogs.filter((l) => l.status === 'relaxed').length;
    const touching = hLogs.filter((l) => l.status === 'touching').length;
    const clenching = hLogs.filter((l) => l.status === 'clenching').length;

    metrics.push({
      hour: h,
      relaxed,
      touching,
      clenching,
      tensionCount: touching + clenching,
    });
  }

  return metrics;
}

/**
 * Análise de gatilhos associados a tensão (encostando ou apertando)
 */
export async function getTriggerMetrics(): Promise<TriggerMetric[]> {
  const all = await getAllLogs();
  const tensionWithTrigger = all.filter(
    (l) => (l.status === 'touching' || l.status === 'clenching') && l.trigger
  );

  const total = tensionWithTrigger.length;
  if (total === 0) return [];

  const counts: Record<string, number> = {};
  tensionWithTrigger.forEach((l) => {
    if (l.trigger) {
      counts[l.trigger] = (counts[l.trigger] || 0) + 1;
    }
  });

  return Object.entries(counts)
    .map(([key, count]) => ({
      trigger: key as JawTrigger,
      label: TRIGGER_LABELS[key] || key,
      count,
      percentage: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

export async function savePainCheck(level: number): Promise<PainCheck> {
  const today = formatDateKey();
  const check: PainCheck = { date: today, level, timestamp: Date.now() };
  try {
    const raw = await AsyncStorage.getItem(KEY_PAIN);
    const list: PainCheck[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((p) => p.date !== today);
    await AsyncStorage.setItem(KEY_PAIN, JSON.stringify([check, ...filtered]));
  } catch (err) {
    console.error('Erro ao salvar nível de dor:', err);
  }
  return check;
}

export async function getTodayPainCheck(): Promise<PainCheck | null> {
  try {
    const today = formatDateKey();
    const raw = await AsyncStorage.getItem(KEY_PAIN);
    if (!raw) return null;
    const list: PainCheck[] = JSON.parse(raw);
    return list.find((p) => p.date === today) || null;
  } catch {
    return null;
  }
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove([
    KEY_ACTIVE_SESSION,
    KEY_FINISHED_SESSIONS,
    KEY_LOGS,
    KEY_PAIN,
    KEY_HANDLED_NOTIFICATIONS,
  ]);
}

export async function isNotificationHandled(id: string): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(KEY_HANDLED_NOTIFICATIONS);
    if (!raw) return false;
    const list: string[] = JSON.parse(raw);
    return list.includes(id);
  } catch {
    return false;
  }
}

export async function markNotificationHandled(id: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY_HANDLED_NOTIFICATIONS);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(id)) {
      list.push(id);
      if (list.length > 50) {
        list.splice(0, list.length - 50);
      }
      await AsyncStorage.setItem(KEY_HANDLED_NOTIFICATIONS, JSON.stringify(list));
    }
  } catch (err) {
    console.warn('Erro ao salvar notificação tratada:', err);
  }
}
