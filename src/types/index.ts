export type JawStatus = 'clenching' | 'relaxed';

export type LogSource = 'notification' | 'app_manual';

export interface JawLog {
  id: string;
  sessionId?: string;
  timestamp: number;
  date: string;      // YYYY-MM-DD
  time: string;      // HH:mm
  hour: number;      // 0-23
  status: JawStatus;
  source: LogSource;
}

export interface MonitoringSession {
  id: string;
  date: string;                  // YYYY-MM-DD
  startedAt: number;             // timestamp ms
  endedAt: number | null;        // timestamp ms se finalizada
  intervalMinutes: number;       // intervalo entre notificações
  plannedHours: number | null;   // duração planejada em horas (1, 2, 4 ou null se livre)
  totalChecks: number;
  relaxedCount: number;
  clenchingCount: number;
  relaxedPercentage: number;
  clenchingPercentage: number;
}

export interface UserSettings {
  defaultIntervalMinutes: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface ActiveSessionState {
  isActive: boolean;
  session: MonitoringSession | null;
  nextNotificationAt: number | null;
  lastLogAt: number | null;
}

export interface DaySummary {
  date: string;
  total: number;
  relaxedCount: number;
  clenchingCount: number;
  relaxedPercentage: number;
  clenchingPercentage: number;
  peakHour: number | null;
}
