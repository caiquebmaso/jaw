import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Activity, BarChart2, Wind, SlidersHorizontal } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../constants/theme';

export type MainTab = 'dashboard' | 'analytics' | 'relief' | 'settings';

interface BottomTabBarProps {
  currentTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  currentTab,
  onSelectTab,
}) => {
  const tabs: { id: MainTab; label: string; Icon: any }[] = [
    { id: 'dashboard', label: 'Painel', Icon: Activity },
    { id: 'analytics', label: 'Análise', Icon: BarChart2 },
    { id: 'relief', label: 'Alívio', Icon: Wind },
    { id: 'settings', label: 'Ajustes', Icon: SlidersHorizontal },
  ];

  return (
    <View style={styles.container}>
      {tabs.map(({ id, label, Icon }) => {
        const isActive = currentTab === id;
        const color = isActive ? theme.colors.textPrimary : theme.colors.textMuted;

        return (
          <TouchableOpacity
            key={id}
            style={styles.tabItem}
            onPress={() => {
              Haptics.selectionAsync();
              onSelectTab(id);
            }}
            activeOpacity={0.7}
          >
            <Icon size={20} color={color} strokeWidth={isActive ? 2.4 : 1.8} />
            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceBorder,
    paddingTop: 10,
    paddingBottom: 14,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  tabLabelActive: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
});
