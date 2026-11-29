import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertTriangle, AlertOctagon, X } from 'lucide-react-native';
import { theme } from '../constants/theme';
import { JawStatus, JawTrigger } from '../types';

interface QuickCheckModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitVote: (status: JawStatus, trigger?: JawTrigger) => void;
}

const TRIGGERS: { id: JawTrigger; label: string }[] = [
  { id: 'focus', label: 'Foco / Trabalho' },
  { id: 'stress', label: 'Estresse / Reunião' },
  { id: 'commute', label: 'Trânsito' },
  { id: 'phone', label: 'Celular' },
  { id: 'other', label: 'Outro' },
];

export const QuickCheckModal: React.FC<QuickCheckModalProps> = ({
  visible,
  onClose,
  onSubmitVote,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedTensionStatus, setSelectedTensionStatus] = useState<JawStatus | null>(null);

  useEffect(() => {
    if (!visible) {
      setSelectedTensionStatus(null);
    }
  }, [visible]);

  const handleSelectState = (status: JawStatus) => {
    if (status === 'relaxed') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSubmitVote('relaxed');
      onClose();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setSelectedTensionStatus(status);
    }
  };

  const handleSelectTrigger = (trigger?: JawTrigger) => {
    Haptics.selectionAsync();
    if (selectedTensionStatus) {
      onSubmitVote(selectedTensionStatus, trigger);
    }
    onClose();
  };

  const sheetPaddingBottom = Math.max(theme.spacing.xl, insets.bottom + 16);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: sheetPaddingBottom }]}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {selectedTensionStatus ? 'Qual o contexto agora?' : 'Check-in da Mandíbula'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeIconBtn}>
              <X size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          {!selectedTensionStatus ? (
            <View style={styles.optionsList}>
              <Text style={styles.subtitle}>
                Observe seus dentes antes de engolir. Como eles estão neste segundo?
              </Text>

              <TouchableOpacity
                style={[styles.stateCard, styles.relaxedCard]}
                onPress={() => handleSelectState('relaxed')}
                activeOpacity={0.75}
              >
                <CheckCircle2 size={22} color={theme.colors.relaxed} />
                <View style={styles.stateCardText}>
                  <Text style={[styles.stateTitle, { color: theme.colors.relaxed }]}>
                    Dentes Afastados (Relaxado)
                  </Text>
                  <Text style={styles.stateDesc}>
                    Espaço livre de 2–4mm entre as arcadas, língua no palato.
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.stateCard, styles.touchingCard]}
                onPress={() => handleSelectState('touching')}
                activeOpacity={0.75}
              >
                <AlertTriangle size={22} color={theme.colors.touching} />
                <View style={styles.stateCardText}>
                  <Text style={[styles.stateTitle, { color: theme.colors.touching }]}>
                    Encostado Leve
                  </Text>
                  <Text style={styles.stateDesc}>
                    Os dentes estão apenas tocando, sem força excessiva.
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.stateCard, styles.clenchingCard]}
                onPress={() => handleSelectState('clenching')}
                activeOpacity={0.75}
              >
                <AlertOctagon size={22} color={theme.colors.clenching} />
                <View style={styles.stateCardText}>
                  <Text style={[styles.stateTitle, { color: theme.colors.clenching }]}>
                    Apertando Forte
                  </Text>
                  <Text style={styles.stateDesc}>
                    Contração muscular ativa, pressionando os dentes.
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.triggerStep}>
              <Text style={styles.subtitle}>
                Identificar o gatilho ajuda a mapear os horários críticos do seu dia.
              </Text>

              <View style={styles.triggersGrid}>
                {TRIGGERS.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={styles.triggerChip}
                    onPress={() => handleSelectTrigger(t.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.triggerChipText}>{t.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.skipBtn}
                onPress={() => handleSelectTrigger(undefined)}
              >
                <Text style={styles.skipBtnText}>Registrar sem contexto</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.lg,
    borderTopRightRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  closeIconBtn: {
    padding: 4,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 19,
  },
  optionsList: {
    gap: 10,
  },
  stateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    gap: 14,
  },
  relaxedCard: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  touchingCard: {
    backgroundColor: theme.colors.touchingSurface,
    borderColor: theme.colors.touchingBorder,
  },
  clenchingCard: {
    backgroundColor: theme.colors.clenchingSurface,
    borderColor: theme.colors.clenchingBorder,
  },
  stateCardText: {
    flex: 1,
    gap: 2,
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  stateDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  triggerStep: {
    gap: theme.spacing.md,
  },
  triggersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  triggerChip: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
  },
  triggerChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  skipBtnText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});
