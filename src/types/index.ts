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
  enabled: boolean;
  startHour: number;        // ex: 8 (08:00)
  endHour: number;          // ex: 20 (20:00)
  frequencyPerDay: number;  // ex: 8 notificações por dia
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  autoReliefGuide: boolean; // Abrir guia de relaxamento ao registrar aperto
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

export interface HourlyDistribution {
  hour: number;
  clenching: number;
  relaxed: number;
}
