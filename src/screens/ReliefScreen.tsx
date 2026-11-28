import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Play, Square, CheckCircle, Info } from 'lucide-react-native';
import { theme } from '../constants/theme';

interface Exercise {
  id: string;
  title: string;
  durationSec: number;
  target: string;
  steps: string[];
}

const EXERCISES: Exercise[] = [
  {
    id: 'decompress',
    title: 'Descompressão Rápida',
    durationSec: 30,
    target: 'Alívio imediato de pressão dental',
    steps: [
      'Encoste a ponta da língua suavemente no céu da boca (posição N).',
      'Solte o ar devagar pela boca deixando o queixo cair pelo peso da gravidade.',
      'Mantenha os dentes afastados e os ombros baixos até o fim do tempo.',
    ],
  },
  {
    id: 'masseter',
    title: 'Liberação do Masseter',
    durationSec: 60,
    target: 'Desmanchar nódulos musculares da bochecha',
    steps: [
      'Localize o músculo masseter na lateral do rosto (logo abaixo das maçãs).',
      'Com dois dedos de cada mão, faça movimentos circulares lentos e firmes.',
      'Deixe a boca entreaberta durante toda a massagem, sem encostar os dentes.',
    ],
  },
  {
    id: 'rocabado',
    title: 'Controle Articular (Rocabado)',
    durationSec: 45,
    target: 'Estabilizar a articulação (ATM) e evitar estalos',
    steps: [
      'Prenda a ponta da língua firmemente no céu da boca.',
      'Abra e feche a boca bem devagar num movimento pequeno, sem tirar a língua do lugar.',
      'Controle o movimento no eixo reto, sem desviar o queixo para os lados.',
    ],
  },
];

export const ReliefScreen: React.FC = () => {
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [completedId, setCompletedId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeExercise) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setCompletedId(activeExercise.id);
          setActiveExercise(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeExercise]);

  const startExercise = (ex: Exercise) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCompletedId(null);
    setActiveExercise(ex);
    setSecondsLeft(ex.durationSec);
  };

  const stopExercise = () => {
    Haptics.selectionAsync();
    setActiveExercise(null);
    setSecondsLeft(0);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Alívio e Fisioterapia</Text>
        <Text style={styles.subtitle}>
          Protocolos clínicos curtos para soltar a musculatura mastigatória quando sentir dor ou cansaço facial.
        </Text>
      </View>

      {/* Player Ativo */}
      {activeExercise && (
        <View style={styles.activePlayerCard}>
          <View style={styles.playerTop}>
            <Text style={styles.playerLabel}>EM EXECUÇÃO</Text>
            <Text style={styles.playerTimer}>{secondsLeft}s</Text>
          </View>

          <Text style={styles.playerTitle}>{activeExercise.title}</Text>

          <View style={styles.stepsList}>
            {activeExercise.steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <Text style={styles.stepNum}>{i + 1}.</Text>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.stopPlayerBtn}
            onPress={stopExercise}
            activeOpacity={0.7}
          >
            <Square size={14} color={theme.colors.textPrimary} />
            <Text style={styles.stopPlayerText}>Interromper Exercício</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de Protocolos */}
      <View style={styles.list}>
        {EXERCISES.map((ex) => {
          const isRunning = activeExercise?.id === ex.id;
          const isCompleted = completedId === ex.id;

          return (
            <View key={ex.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>{ex.title}</Text>
                  <Text style={styles.cardTarget}>{ex.target}</Text>
                </View>

                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>{ex.durationSec}s</Text>
                </View>
              </View>

              <View style={styles.previewSteps}>
                {ex.steps.map((s, idx) => (
                  <Text key={idx} style={styles.previewStepText}>
                    • {s}
                  </Text>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.playBtn, isRunning && styles.playBtnDisabled]}
                onPress={() => startExercise(ex)}
                disabled={isRunning}
                activeOpacity={0.8}
              >
                {isCompleted ? (
                  <>
                    <CheckCircle size={16} color={theme.colors.relaxed} />
                    <Text style={[styles.playBtnText, { color: theme.colors.relaxed }]}>
                      Concluído • Repetir
                    </Text>
                  </>
                ) : (
                  <>
                    <Play size={15} color={theme.colors.actionPrimaryText} />
                    <Text style={styles.playBtnText}>
                      {isRunning ? 'Em andamento...' : 'Iniciar Protocolo Guiado'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      {/* Nota educativa */}
      <View style={styles.infoNote}>
        <Info size={16} color={theme.colors.textSecondary} />
        <Text style={styles.infoNoteText}>
          O contato contínuo entre os dentes durante o dia gera fadiga nos músculos masseter e temporal, causando dores de cabeça tensionais e zumbido.
        </Text>
      </View>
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
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 19,
  },
  activePlayerCard: {
    backgroundColor: theme.colors.relaxedSurface,
    borderWidth: 1.5,
    borderColor: theme.colors.relaxed,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  playerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.relaxed,
    letterSpacing: 0.8,
  },
  playerTimer: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  playerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  stepsList: {
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.relaxed,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 19,
  },
  stopPlayerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.sm,
  },
  stopPlayerText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  list: {
    gap: theme.spacing.md,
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
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  cardTarget: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  durationBadge: {
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  previewSteps: {
    gap: 4,
  },
  previewStepText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 17,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
  },
  playBtnDisabled: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  playBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.actionPrimaryText,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 17,
  },
});
