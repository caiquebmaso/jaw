import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';

export type TabType = 'home' | 'report' | 'settings';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isMonitoring: boolean;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, onSelectTab, isMonitoring }) => {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.logoRow}>
          <Text style={styles.logoText}>JAW</Text>
          <View style={[styles.statusDot, isMonitoring ? styles.dotActive : styles.dotInactive]} />
          <Text style={styles.statusLabel}>
            {isMonitoring ? 'Ativo' : 'Pausado'}
          </Text>
        </View>
      </View>

      {/* Abas Minimalistas */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tabButton, currentTab === 'home' && styles.tabButtonActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('home');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, currentTab === 'home' && styles.tabTextActive]}>
            Agora
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, currentTab === 'report' && styles.tabButtonActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('report');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, currentTab === 'report' && styles.tabTextActive]}>
            Relatório
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, currentTab === 'settings' && styles.tabButtonActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('settings');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, currentTab === 'settings' && styles.tabTextActive]}>
            Ajustes
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceBorder,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logoText: {
    color: theme.colors.textPrimary,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 4,
  },
  dotActive: {
    backgroundColor: theme.colors.relaxed,
  },
  dotInactive: {
    backgroundColor: theme.colors.textMuted,
  },
  statusLabel: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  tabButtonActive: {
    backgroundColor: theme.colors.surfaceHover,
  },
  tabText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: theme.colors.textPrimary,
  },
});
