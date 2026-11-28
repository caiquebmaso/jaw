export const theme = {
  colors: {
    // Fundo claro, limpo e acolhedor (estilo Apple Health / Oura / Fisioterapia)
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceBorder: '#E2E8F0',
    surfaceSubtle: '#F1F5F9',

    // Tipografia em ardósia nítida
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',

    // Botões e Ações Principais
    actionPrimary: '#0F172A',
    actionPrimaryText: '#FFFFFF',

    // Estados de Monitoramento
    relaxed: '#059669',          // Verde esmeralda calmo
    relaxedSurface: '#ECFDF5',   // Fundo verde muito sutil
    relaxedBorder: '#A7F3D0',

    clenching: '#E11D48',        // Rosa/vermelho suave
    clenchingSurface: '#FFF1F2',
    clenchingBorder: '#FECDD3',

    accent: '#2563EB',           // Azul discreto
    danger: '#E11D48',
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
    lg: 24,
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
