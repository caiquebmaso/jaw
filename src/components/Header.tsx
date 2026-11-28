import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';

export type TabType = 'home' | 'report' | 'settings';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isActive: boolean;
  intervalMinutes: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  isActive,
  intervalMinutes,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <Text style={styles.brandTitle}>JAW</Text>
          <View style={[styles.statusBadge, isActive ? styles.badgeActive : styles.badgeInactive]}>
            <View style={[styles.statusDot, isActive ? styles.dotActive : styles.dotInactive]} />
            <Text style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextInactive]}>
              {isActive ? `A cada ${intervalMinutes} min` : 'Pausado'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.navigation}>
        <TouchableOpacity
          style={[styles.navItem, currentTab === 'home' && styles.navItemActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('home');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navText, currentTab === 'home' && styles.navTextActive]}>
            Monitor
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, currentTab === 'report' && styles.navItemActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('report');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navText, currentTab === 'report' && styles.navTextActive]}>
            Histórico
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, currentTab === 'settings' && styles.navItemActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelectTab('settings');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.navText, currentTab === 'settings' && styles.navTextActive]}>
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
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  topRow: {
    marginBottom: theme.spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTitle: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
  },
  badgeActive: {
    backgroundColor: theme.colors.relaxedSurface,
    borderColor: theme.colors.relaxedBorder,
  },
  badgeInactive: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.surfaceBorder,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: theme.colors.relaxed,
  },
  dotInactive: {
    backgroundColor: theme.colors.textMuted,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextActive: {
    color: theme.colors.relaxed,
  },
  statusTextInactive: {
    color: theme.colors.textMuted,
  },
  navigation: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.borderRadius.sm,
    padding: 3,
  },
  navItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: theme.borderRadius.xs,
  },
  navItemActive: {
    backgroundColor: theme.colors.surface,
    ...theme.shadow.card,
  },
  navText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  navTextActive: {
    color: theme.colors.textPrimary,
  },
});
