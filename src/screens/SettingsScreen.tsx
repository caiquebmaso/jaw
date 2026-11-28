import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';
import { UserSettings } from '../types';
import { triggerTestNotificationAsync } from '../services/notifications';

interface SettingsScreenProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  onClearData: () => void;
}

const FREQUENCY_OPTIONS = [4, 6, 8, 10, 12];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onClearData,
}) => {
  const [testing, setTesting] = useState(false);

  const toggleEnabled = (val: boolean) => {
    Haptics.selectionAsync();
    onUpdateSettings({ ...settings, enabled: val });
  };

  const setFrequency = (freq: number) => {
    Haptics.selectionAsync();
    onUpdateSettings({ ...settings, frequencyPerDay: freq });
  };

  const handleTestNotification = async () => {
    setTesting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await triggerTestNotificationAsync();
      Alert.alert(
        'Notificação enviada!',
        'Em 3 segundos você receberá uma notificação com os botões [Apertando] e [Relaxado]. Feche ou bloqueie o app para testar.'
      );
    } catch {
      Alert.alert('Erro', 'Não foi possível disparar a notificação de teste.');
    } finally {
      setTimeout(() => setTesting(false), 3000);
    }
  };

  const confirmClearData = () => {
    Alert.alert(
      'Limpar Histórico',
      'Tem certeza de que deseja apagar todos os registros de apertamento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar Tudo',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            onClearData();
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Ajustes do Jaw</Text>
      <Text style={styles.screenSubtitle}>
        Configure lembretes com fricção zero
      </Text>

      {/* Seção Principal de Notificações */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Lembretes de Vigília</Text>
            <Text style={styles.rowSubtitle}>
              Dispara notificações aleatórias com botões rápidos
            </Text>
          </View>
          <Switch
            value={settings.enabled}
            onValueChange={toggleEnabled}
            trackColor={{ false: theme.colors.surfaceHover, true: theme.colors.relaxed }}
            thumbColor="#fff"
          />
        </View>

        {settings.enabled && (
          <>
            <View style={styles.divider} />

            {/* Janela de Horário */}
            <View style={styles.sectionBlock}>
              <Text style={styles.blockTitle}>Janela Ativa</Text>
              <Text style={styles.blockSubtitle}>
                Horário em que você costuma estar acordado/trabalhando
              </Text>
              <View style={styles.timeBadgeContainer}>
                <View style={styles.timeBadge}>
                  <Text style={styles.timeBadgeLabel}>Início</Text>
                  <Text style={styles.timeBadgeValue}>
                    {String(settings.startHour).padStart(2, '0')}:00
                  </Text>
                </View>
                <Text style={styles.timeArrow}>→</Text>
                <View style={styles.timeBadge}>
                  <Text style={styles.timeBadgeLabel}>Fim</Text>
                  <Text style={styles.timeBadgeValue}>
                    {String(settings.endHour).padStart(2, '0')}:00
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Frequência Diária */}
            <View style={styles.sectionBlock}>
              <Text style={styles.blockTitle}>Quantas vezes por dia?</Text>
              <Text style={styles.blockSubtitle}>
                Recomendado pelos dentistas: 6 a 10 vezes
              </Text>
              <View style={styles.freqOptionsContainer}>
                {FREQUENCY_OPTIONS.map((num) => {
                  const isSelected = settings.frequencyPerDay === num;
                  return (
                    <TouchableOpacity
                      key={num}
                      style={[
                        styles.freqButton,
                        isSelected && styles.freqButtonSelected,
                      ]}
                      onPress={() => setFrequency(num)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.freqText,
                          isSelected && styles.freqTextSelected,
                        ]}
                      >
                        {num}x
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </>
        )}
      </View>

      {/* Comportamento e Biofeedback */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Guia de Alívio Rápido</Text>
            <Text style={styles.rowSubtitle}>
              Abre a pausa de 15s ao registrar que está apertando
            </Text>
          </View>
          <Switch
            value={settings.autoReliefGuide}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              onUpdateSettings({ ...settings, autoReliefGuide: val });
            }}
            trackColor={{ false: theme.colors.surfaceHover, true: theme.colors.relaxed }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Vibração Tátil</Text>
            <Text style={styles.rowSubtitle}>Feedback suave nos botões</Text>
          </View>
          <Switch
            value={settings.vibrationEnabled}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              onUpdateSettings({ ...settings, vibrationEnabled: val });
            }}
            trackColor={{ false: theme.colors.surfaceHover, true: theme.colors.relaxed }}
            thumbColor="#fff"
          />
        </View>
      </View>

      {/* Teste Imediato da Notificação */}
      <View style={styles.card}>
        <Text style={styles.blockTitle}>Validação do Sistema</Text>
        <Text style={styles.blockSubtitle}>
          Dispara uma notificação nativa em 3 segundos para confirmar que seu celular não está bloqueando alertas
        </Text>
        <TouchableOpacity
          style={styles.testButton}
          onPress={handleTestNotification}
          disabled={testing}
          activeOpacity={0.8}
        >
          <Text style={styles.testButtonText}>
            {testing ? 'Disparando teste...' : '🔔 Testar Notificação Agora (3s)'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Zona de Perigo / Limpeza */}
      <TouchableOpacity
        style={styles.clearButton}
        onPress={confirmClearData}
        activeOpacity={0.7}
      >
        <Text style={styles.clearButtonText}>Limpar Todos os Registros</Text>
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
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  screenTitle: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  screenSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginTop: -8,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    gap: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  rowSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceBorder,
  },
  sectionBlock: {
    gap: theme.spacing.xs,
  },
  blockTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  blockSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  timeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  timeBadge: {
    flex: 1,
    backgroundColor: theme.colors.surfaceHover,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  timeBadgeLabel: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  timeBadgeValue: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  timeArrow: {
    color: theme.colors.textMuted,
    fontSize: 18,
  },
  freqOptionsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  freqButton: {
    flex: 1,
    backgroundColor: theme.colors.surfaceHover,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  freqButtonSelected: {
    backgroundColor: theme.colors.relaxed,
    borderColor: theme.colors.relaxed,
  },
  freqText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  freqTextSelected: {
    color: '#0B0F19',
  },
  testButton: {
    backgroundColor: theme.colors.surfaceHover,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  testButtonText: {
    color: theme.colors.accent,
    fontSize: 15,
    fontWeight: '700',
  },
  clearButton: {
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  clearButtonText: {
    color: theme.colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
});
