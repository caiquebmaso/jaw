export const theme = {
  colors: {
    background: '#F7F8FA',
    surface: '#FFFFFF',
    surfaceBorder: '#E5E7EB',
    surfaceSubtle: '#F1F5F9',

    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',

    actionPrimary: '#0F172A',
    actionPrimaryText: '#FFFFFF',

    // 3 Estados Clínicos (BruxApp pattern)
    relaxed: '#059669',          // Verde esmeralda: dentes afastados
    relaxedSurface: '#ECFDF5',
    relaxedBorder: '#A7F3D0',

    touching: '#D97706',         // Âmbar: dentes encostados sem força
    touchingSurface: '#FFFBEB',
    touchingBorder: '#FDE68A',

    clenching: '#DC2626',        // Vermelho clínico: apertando forte
    clenchingSurface: '#FEF2F2',
    clenchingBorder: '#FECACA',

    accent: '#2563EB',
    accentSurface: '#EFF6FF',
    danger: '#DC2626',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 22,
    full: 9999,
  },
  shadow: {
    card: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
    },
  },
};

export const TRIGGER_LABELS: Record<string, string> = {
  focus: 'Foco / Trabalho',
  stress: 'Estresse / Reunião',
  commute: 'Trânsito',
  phone: 'Celular',
  other: 'Outro',
};
