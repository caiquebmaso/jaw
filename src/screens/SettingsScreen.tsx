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
import { Bell, RotateCcw, Trash2, Info } from 'lucide-react-native';
import { theme } from '../constants/theme';
import { UserConfig } from '../types';
import { triggerImmediateTestNotification } from '../services/notifications';

interface SettingsScreenProps {
  config: UserConfig;
  hasPermission: boolean;
  onOpenDeviceSettings: () => void;
  onUpdateConfig: (newConfig: UserConfig) => void;
  onClearData: () => void;
  onResetOnboarding: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  config,
  hasPermission,
  onOpenDeviceSettings,
  onUpdateConfig,
  onClearData,
  onResetOnboarding,
}) => {
  const [testing, setTesting] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await triggerImmediateTestNotification(config);
      Alert.alert(
        'Teste enviado',
        'Aguarde 3 segundos. Toque na notificação quando ela aparecer para abrir o Check-in Rápido instantaneamente.'
      );
    } catch {
      Alert.alert('Erro', 'Verifique se as permissões estão ativas.');
    } finally {
      setTimeout(() => setTesting(false), 3000);
    }
  };

  const confirmClear = () => {
    Alert.alert(
      'Limpar todos os dados',
      'Apagar todas as sessões, gráficos e logs registrados no aparelho?',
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
      <View style={styles.header}>
        <Text style={styles.title}>Ajustes e Sistema</Text>
        <Text style={styles.subtitle}>
          Preferências de alertas, notificações e gerenciamento de dados.
        </Text>
      </View>

      {/* Permissão Nativa */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Notificações no Aparelho</Text>
            <Text style={styles.rowSub}>
              {hasPermission
                ? 'Autorizadas pelo sistema operacional'
                : 'Bloqueadas nas configurações do celular'}
            </Text>
          </View>
          <View style={[styles.badge, hasPermission ? styles.badgeOk : styles.badgeErr]}>
            <Text style={[styles.badgeText, hasPermission ? styles.badgeTextOk : styles.badgeTextErr]}>
              {hasPermission ? 'Ativo' : 'Bloqueado'}
            </Text>
          </View>
        </View>

        {!hasPermission && (
          <TouchableOpacity style={styles.actionBtn} onPress={onOpenDeviceSettings}>
            <Text style={styles.actionBtnText}>Abrir Configurações do Celular</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Comportamento */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Variação Inteligente (±20%)</Text>
            <Text style={styles.rowSub}>
              Evita previsibilidade do alarme em intervalos acima de 5 min
            </Text>
          </View>
          <Switch
            value={config.smartJitter}
            onValueChange={(v) => {
              Haptics.selectionAsync();
              onUpdateConfig({ ...config, smartJitter: v });
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Som nos alertas</Text>
            <Text style={styles.rowSub}>Tocar alerta sonoro ao notificar</Text>
          </View>
          <Switch
            value={config.soundEnabled}
            onValueChange={(v) => {
              Haptics.selectionAsync();
              onUpdateConfig({ ...config, soundEnabled: v });
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Vibração tátil</Text>
            <Text style={styles.rowSub}>Feedback háptico nos botões e notificações</Text>
          </View>
          <Switch
            value={config.vibrationEnabled}
            onValueChange={(v) => {
              Haptics.selectionAsync();
              onUpdateConfig({ ...config, vibrationEnabled: v });
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Diagnóstico e Nota Técnica */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Teste de Notificação</Text>
        <TouchableOpacity
          style={styles.testBtn}
          onPress={handleTest}
          disabled={testing}
          activeOpacity={0.75}
        >
          <Bell size={16} color={theme.colors.textPrimary} />
          <Text style={styles.testBtnText}>
            {testing ? 'Enviando em 3s...' : 'Disparar Notificação de Teste (3s)'}
          </Text>
        </TouchableOpacity>

        <View style={styles.techNote}>
          <Info size={15} color={theme.colors.textSecondary} />
          <Text style={styles.techNoteText}>
            Nota sobre o Expo Go: No aplicativo de testes Expo Go, o Android oculta botões diretos no banner por limitação do container compartilhado — tocar na notificação abre o Check-in instantâneo. No APK nativo compilado via EAS (`eas.json` pronto), os 3 botões aparecem direto na barra de notificação.
          </Text>
        </View>
      </View>

      {/* Manutenção */}
      <View style={styles.maintenanceRow}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onResetOnboarding}>
          <RotateCcw size={14} color={theme.colors.textSecondary} />
          <Text style={styles.secondaryBtnText}>Refazer Config. Inicial</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dangerBtn} onPress={confirmClear}>
          <Trash2 size={14} color={theme.colors.danger} />
          <Text style={styles.dangerBtnText}>Limpar Dados</Text>
        </TouchableOpacity>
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  badgeOk: {
    backgroundColor: theme.colors.relaxedSurface,
  },
  badgeErr: {
    backgroundColor: theme.colors.clenchingSurface,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextOk: {
    color: theme.colors.relaxed,
  },
  badgeTextErr: {
    color: theme.colors.danger,
  },
  actionBtn: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },
  actionBtnText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceBorder,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  techNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    padding: 12,
    borderRadius: theme.borderRadius.sm,
  },
  techNoteText: {
    flex: 1,
    fontSize: 11,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  maintenanceRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  dangerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.clenchingSurface,
    borderWidth: 1,
    borderColor: theme.colors.clenchingBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
  },
  dangerBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
  },
});
