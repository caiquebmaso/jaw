export type JawStatus = 'clenching' | 'relaxed';

export type LogSource = 'notification' | 'app_manual';

export interface JawLog {
  id: string;
  timestamp: number; // Unix timestamp em ms
  date: string;      // YYYY-MM-DD
  time: string;      // HH:mm
  hour: number;      // 0-23
  status: JawStatus;
  source: LogSource;
}

export interface UserSettings {
  intervalMinutes: number; // Intervalo configurado pelo usuário (15, 30, 45, 60...)
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface SessionState {
  isActive: boolean;
  startedAt: number | null;
  nextNotificationAt: number | null;
  lastLogAt: number | null;
  lastLogStatus: JawStatus | null;
  intervalMinutes: number;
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
