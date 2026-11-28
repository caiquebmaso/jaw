import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  JawLog,
  MonitoringSession,
  UserSettings,
  ActiveSessionState,
  JawStatus,
  LogSource,
  DaySummary,
} from '../types';

const STORAGE_KEY_SESSIONS = '@jaw_sessions_v3';
const STORAGE_KEY_ACTIVE_SESSION = '@jaw_active_session_v3';
const STORAGE_KEY_LOGS = '@jaw_logs_v3';
const STORAGE_KEY_SETTINGS = '@jaw_settings_v3';

export const DEFAULT_SETTINGS: UserSettings = {
  defaultIntervalMinutes: 30,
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

/**
 * Retorna a sessão ativa no momento (ou null se não houver nenhuma em andamento)
 */
export async function getActiveSession(): Promise<MonitoringSession | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_ACTIVE_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as MonitoringSession;
  } catch {
    return null;
  }
}

/**
 * Inicia uma NOVA sessão isolada, zerando o placar
 */
export async function startNewSession(
  intervalMinutes: number,
  plannedHours: number | null = null
): Promise<MonitoringSession> {
  const now = new Date();
  const session: MonitoringSession = {
    id: `session_${now.getTime()}_${Math.random().toString(36).substring(2, 6)}`,
    date: formatDateKey(now),
    startedAt: now.getTime(),
    endedAt: null,
    intervalMinutes,
    plannedHours,
    totalChecks: 0,
    relaxedCount: 0,
    clenchingCount: 0,
    relaxedPercentage: 0,
    clenchingPercentage: 0,
  };

  await AsyncStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, JSON.stringify(session));
  return session;
}

/**
 * Registra uma resposta (voto) na sessão ativa
 */
export async function recordVoteInActiveSession(
  status: JawStatus,
  source: LogSource = 'app_manual'
): Promise<{ success: boolean; session: MonitoringSession | null; log?: JawLog; reason?: string }> {
  const activeSession = await getActiveSession();
  const now = new Date();
  const nowMs = now.getTime();

  // Cria o log individual
  const log: JawLog = {
    id: `log_${nowMs}_${Math.random().toString(36).substring(2, 6)}`,
    sessionId: activeSession ? activeSession.id : undefined,
    timestamp: nowMs,
    date: formatDateKey(now),
    time: formatTimeKey(now),
    hour: now.getHours(),
    status,
    source,
  };

  try {
    // Salva nos logs gerais
    const rawLogs = await AsyncStorage.getItem(STORAGE_KEY_LOGS);
    const logs: JawLog[] = rawLogs ? JSON.parse(rawLogs) : [];
    await AsyncStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify([log, ...logs]));

    // Se houver sessão ativa, atualiza os dados da sessão
    if (activeSession) {
      const newTotal = activeSession.totalChecks + 1;
      const newRelaxed = activeSession.relaxedCount + (status === 'relaxed' ? 1 : 0);
      const newClenching = activeSession.clenchingCount + (status === 'clenching' ? 1 : 0);

      const updatedSession: MonitoringSession = {
        ...activeSession,
        totalChecks: newTotal,
        relaxedCount: newRelaxed,
        clenchingCount: newClenching,
        relaxedPercentage: Math.round((newRelaxed / newTotal) * 100),
        clenchingPercentage: Math.round((newClenching / newTotal) * 100),
      };

      await AsyncStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, JSON.stringify(updatedSession));
      return { success: true, session: updatedSession, log };
    }

    return { success: true, session: null, log };
  } catch (error) {
    console.error('Erro ao registrar voto na sessão:', error);
    return { success: false, session: null, reason: 'Erro interno de gravação' };
  }
}

/**
 * Encerra a sessão ativa e a move para a lista de sessões concluídas
 */
export async function finishActiveSession(): Promise<MonitoringSession | null> {
  const active = await getActiveSession();
  if (!active) return null;

  const finished: MonitoringSession = {
    ...active,
    endedAt: Date.now(),
  };

  try {
    const rawSessions = await AsyncStorage.getItem(STORAGE_KEY_SESSIONS);
    const list: MonitoringSession[] = rawSessions ? JSON.parse(rawSessions) : [];
    await AsyncStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify([finished, ...list]));
    await AsyncStorage.removeItem(STORAGE_KEY_ACTIVE_SESSION);
    return finished;
  } catch (error) {
    console.error('Erro ao finalizar sessão:', error);
    return active;
  }
}

/**
 * Retorna todas as sessões finalizadas
 */
export async function getAllFinishedSessions(): Promise<MonitoringSession[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_SESSIONS);
    if (!raw) return [];
    return JSON.parse(raw) as MonitoringSession[];
  } catch {
    return [];
  }
}

/**
 * Limpa todos os dados
 */
export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEY_SESSIONS,
    STORAGE_KEY_ACTIVE_SESSION,
    STORAGE_KEY_LOGS,
  ]);
}

/**
 * Calcula resumo do dia com base em todos os logs da data
 */
export async function getDaySummary(dateKey: string = formatDateKey()): Promise<DaySummary> {
  try {
    const rawLogs = await AsyncStorage.getItem(STORAGE_KEY_LOGS);
    const allLogs: JawLog[] = rawLogs ? JSON.parse(rawLogs) : [];
    const dayLogs = allLogs.filter((l) => l.date === dateKey);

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
    let max = 0;
    for (const [h, count] of Object.entries(hourCounts)) {
      if (count > max) {
        max = count;
        peakHour = Number(h);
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
  } catch {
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
}
