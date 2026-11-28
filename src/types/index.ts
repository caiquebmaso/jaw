export type JawStatus = 'relaxed' | 'touching' | 'clenching';

export type JawTrigger = 'focus' | 'stress' | 'commute' | 'phone' | 'other';

export type LogSource = 'notification_action' | 'notification_tap' | 'app_manual';

export interface JawLog {
  id: string;
  sessionId?: string;
  timestamp: number;
  date: string;      // YYYY-MM-DD
  time: string;      // HH:mm
  hour: number;      // 0-23
  status: JawStatus;
  trigger?: JawTrigger;
  source: LogSource;
}

export interface PainCheck {
  date: string;      // YYYY-MM-DD
  level: number;     // 0 a 10
  timestamp: number;
}

export interface MonitoringSession {
  id: string;
  name: string;
  date: string;
  startedAt: number;
  endedAt: number | null;
  intervalMinutes: number;
  plannedHours: number | null;
  smartJitter: boolean;
  totalChecks: number;
  relaxedCount: number;
  touchingCount: number;
  clenchingCount: number;
  jawScore: number; // 0 a 100
}

export interface UserConfig {
  hasCompletedOnboarding: boolean;
  defaultIntervalMinutes: number;
  activeWindowStart: number; // ex: 8 (08:00)
  activeWindowEnd: number;   // ex: 20 (20:00)
  smartJitter: boolean;      // variação sutil anti-habituação
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface HourlyMetric {
  hour: number;
  relaxed: number;
  touching: number;
  clenching: number;
  tensionCount: number;
}

export interface TriggerMetric {
  trigger: JawTrigger;
  label: string;
  count: number;
  percentage: number;
}
