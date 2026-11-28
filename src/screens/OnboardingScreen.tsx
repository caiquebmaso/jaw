import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ShieldCheck, Clock, Sparkles } from 'lucide-react-native';
import { theme } from '../constants/theme';

interface OnboardingScreenProps {
  onComplete: (intervalMinutes: number, smartJitter: boolean) => void;
}

const PRESETS = [
  { label: '1 min (teste)', value: 1 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '60 min', value: 60 },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [interval, setInterval] = useState(30);
  const [customVal, setCustomVal] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [smartJitter, setSmartJitter] = useState(true);

  const handleStart = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const finalInterval = isCustom && parseInt(customVal, 10) > 0
      ? parseInt(customVal, 10)
      : interval;
    onComplete(finalInterval, smartJitter);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.brand}>JAW</Text>
        <Text style={styles.headline}>
          Reeduque sua mandíbula com consciência em tempo real.
        </Text>
        <Text style={styles.description}>
          O apertamento diurno acontece no piloto automático durante o trabalho ou estresse. Vamos configurar seu ritmo inicial para você quebrar esse hábito.
        </Text>
      </View>

      {/* Passo 1: Intervalo */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Clock size={18} color={theme.colors.textPrimary} />
          <Text style={styles.cardTitle}>Com que frequência quer ser lembrado?</Text>
        </View>

        <View style={styles.presetsGrid}>
          {PRESETS.map((p) => {
            const active = !isCustom && interval === p.value;
            return (
              <TouchableOpacity
                key={p.value}
                style={[styles.presetBtn, active && styles.presetBtnActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setIsCustom(false);
                  setInterval(p.value);
                }}
              >
                <Text style={[styles.presetText, active && styles.presetTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[styles.presetBtn, isCustom && styles.presetBtnActive]}
            onPress={() => {
              Haptics.selectionAsync();
              setIsCustom(true);
            }}
          >
            <Text style={[styles.presetText, isCustom && styles.presetTextActive]}>
              Personalizado
            </Text>
          </TouchableOpacity>
        </View>

        {isCustom && (
          <View style={styles.customRow}>
            <TextInput
              style={styles.input}
              placeholder="Digite em minutos (ex: 2, 20)"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="numeric"
              value={customVal}
              onChangeText={setCustomVal}
            />
            <Text style={styles.unit}>minutos</Text>
          </View>
        )}
      </View>

      {/* Passo 2: Variação Inteligente */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchTextCol}>
            <View style={styles.cardHeader}>
              <Sparkles size={16} color={theme.colors.accent} />
              <Text style={styles.cardTitle}>Variação Inteligente (±20%)</Text>
            </View>
            <Text style={styles.switchDesc}>
              Evita que seu cérebro se acostume com horários exatos de relógio (recomendado para intervalos acima de 5 min).
            </Text>
          </View>
          <Switch
            value={smartJitter}
            onValueChange={(v) => {
              Haptics.selectionAsync();
              setSmartJitter(v);
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Passo 3: Ciência do Repouso */}
      <View style={styles.scienceBox}>
        <ShieldCheck size={18} color={theme.colors.relaxed} />
        <Text style={styles.scienceText}>
          Regra de ouro: Lábios fechados sem força, dentes afastados por 2–4mm e ponta da língua no céu da boca.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.ctaButton}
        onPress={handleStart}
        activeOpacity={0.85}
      >
        <Text style={styles.ctaText}>Salvar e Iniciar Acompanhamento</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  hero: {
    gap: 8,
  },
  brand: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 3,
    color: theme.colors.relaxed,
  },
  headline: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.6,
    lineHeight: 32,
  },
  description: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    padding: theme.spacing.lg,
    ...theme.shadow.card,
    gap: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetBtn: {
    flexBasis: '48%',
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  presetBtnActive: {
    backgroundColor: theme.colors.actionPrimary,
    borderColor: theme.colors.actionPrimary,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  presetTextActive: {
    color: theme.colors.actionPrimaryText,
    fontWeight: '700',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.background,
  },
  unit: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
    gap: 4,
  },
  switchDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 17,
  },
  scienceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.relaxedSurface,
    borderWidth: 1,
    borderColor: theme.colors.relaxedBorder,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    gap: 12,
  },
  scienceText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  ctaButton: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 16,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  ctaText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 15,
    fontWeight: '700',
  },
});
