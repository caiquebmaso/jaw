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
import * as Notifications from 'expo-notifications';
import { theme } from '../constants/theme';
import { UserSettings } from '../types';
import { JAW_CATEGORY_ID } from '../services/notifications';

interface SettingsScreenProps {
  settings: UserSettings;
  hasPermission: boolean;
  onOpenSettings: () => void;
  onUpdateSettings: (newSettings: UserSettings) => void;
  onClearData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  hasPermission,
  onOpenSettings,
  onUpdateSettings,
  onClearData,
}) => {
  const [testing, setTesting] = useState(false);

  const handleTestNotification = async () => {
    setTesting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Teste de Alerta - Jaw',
          body: 'Como está sua mandíbula agora? Responda pelos botões abaixo:',
          categoryIdentifier: JAW_CATEGORY_ID,
          sound: settings.soundEnabled,
          priority: Notifications.AndroidNotificationPriority.MAX,
          vibrate: settings.vibrationEnabled ? [0, 250, 150, 250] : undefined,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 3,
          channelId: 'jaw_interval_channel',
        },
      });

      Alert.alert(
        'Alerta agendado',
        'Em 3 segundos você receberá uma notificação com os botões [Apertando] e [Desencostados].'
      );
    } catch (e) {
      console.error(e);
      Alert.alert('Erro', 'Não foi possível agendar o teste.');
    } finally {
      setTimeout(() => setTesting(false), 3000);
    }
  };

  const confirmClear = () => {
    Alert.alert(
      'Limpar histórico',
      'Deseja apagar todos os registros de monitoramento salvos no aparelho?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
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
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Preferências</Text>
        <Text style={styles.subtitle}>
          Configurações de alerta e comportamento no aparelho.
        </Text>
      </View>

      {/* Status da Permissão no Aparelho */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Permissão no Aparelho</Text>
            <Text style={styles.rowSub}>
              {hasPermission
                ? 'Notificações autorizadas pelo sistema operacional'
                : 'Notificações bloqueadas nas configurações do celular'}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              hasPermission ? styles.badgeGranted : styles.badgeDenied,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                hasPermission ? styles.badgeTextGranted : styles.badgeTextDenied,
              ]}
            >
              {hasPermission ? 'Ativo' : 'Bloqueado'}
            </Text>
          </View>
        </View>

        {!hasPermission && (
          <TouchableOpacity
            style={styles.openSettingsBtn}
            onPress={onOpenSettings}
            activeOpacity={0.8}
          >
            <Text style={styles.openSettingsBtnText}>
              Abrir Configurações do Celular para Ativar
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Som nos alertas</Text>
            <Text style={styles.rowSub}>Tocar áudio padrão do sistema ao notificar</Text>
          </View>
          <Switch
            value={settings.soundEnabled}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              onUpdateSettings({ ...settings, soundEnabled: val });
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Vibração</Text>
            <Text style={styles.rowSub}>Vibração física do aparelho nas notificações e toques</Text>
          </View>
          <Switch
            value={settings.vibrationEnabled}
            onValueChange={(val) => {
              Haptics.selectionAsync();
              onUpdateSettings({ ...settings, vibrationEnabled: val });
            }}
            trackColor={{ false: theme.colors.surfaceBorder, true: theme.colors.relaxed }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Diagnóstico */}
      {/* Status da Permissão no Aparelho */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Permissão no Aparelho</Text>
            <Text style={styles.rowSub}>
              {hasPermission
                ? 'Notificações autorizadas pelo sistema operacional'
                : 'Notificações bloqueadas nas configurações do celular'}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              hasPermission ? styles.badgeGranted : styles.badgeDenied,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                hasPermission ? styles.badgeTextGranted : styles.badgeTextDenied,
              ]}
            >
              {hasPermission ? 'Ativo' : 'Bloqueado'}
            </Text>
          </View>
        </View>

        {!hasPermission && (
          <TouchableOpacity
            style={styles.openSettingsBtn}
            onPress={onOpenSettings}
            activeOpacity={0.8}
          >
            <Text style={styles.openSettingsBtnText}>
              Abrir Configurações do Celular para Ativar
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Diagnóstico de Notificação</Text>
        <Text style={styles.cardBody}>
          Dispara uma notificação nativa em 3 segundos para confirmar se os botões interativos e o som estão funcionando no seu aparelho.
        </Text>
        <TouchableOpacity
          style={styles.testButton}
          onPress={handleTestNotification}
          disabled={testing}
          activeOpacity={0.7}
        >
          <Text style={styles.testButtonText}>
            {testing ? 'Disparando...' : 'Testar Notificação Agora (3s)'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.clearButton} onPress={confirmClear} activeOpacity={0.7}>
        <Text style={styles.clearButtonText}>Apagar histórico de registros</Text>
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
  headerBlock: {
    gap: theme.spacing.xs,
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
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
  cardSectionTitle: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  cardBody: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -4,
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
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  badgeGranted: {
    backgroundColor: theme.colors.relaxedSurface,
  },
  badgeDenied: {
    backgroundColor: '#FEE2E2',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextGranted: {
    color: theme.colors.relaxed,
  },
  badgeTextDenied: {
    color: theme.colors.danger,
  },
  openSettingsBtn: {
    backgroundColor: theme.colors.actionPrimary,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  openSettingsBtnText: {
    color: theme.colors.actionPrimaryText,
    fontSize: 13,
    fontWeight: '700',
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceBorder,
  },
  testButton: {
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  testButtonText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  clearButton: {
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  clearButtonText: {
    color: theme.colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
});
