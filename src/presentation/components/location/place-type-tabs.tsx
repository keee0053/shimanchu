import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  PLACE_ISLAND_TYPES,
  type PlaceIslandType,
  type RegisteredPlaces,
} from '@/domain/entities/island';
import { ThemedText } from '@/presentation/components/themed-text';
import { PLACE_ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type PlaceTypeTabsProps = {
  selectedType: PlaceIslandType;
  savedPlaces: RegisteredPlaces | undefined;
  onSelect: (type: PlaceIslandType) => void;
};

/**
 * 家・学校の登録対象を切り替えるタブバー
 */
export function PlaceTypeTabs({ selectedType, savedPlaces, onSelect }: PlaceTypeTabsProps) {
  return (
    <View style={styles.tabRow}>
      {PLACE_ISLAND_TYPES.map((type) => {
        const active = type === selectedType;
        const label = PLACE_ISLAND_LABELS[type].label;
        const registered = Boolean(savedPlaces?.[type]);
        return (
          <Pressable
            key={type}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(type)}
            style={({ pressed }) => [
              styles.tabButton,
              active && styles.tabButtonActive,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText
              type="smallBold"
              style={active ? styles.tabTextActive : styles.tabTextInactive}
            >
              {label}（{registered ? '登録済み' : '未登録'}）
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
  },
  tabButtonActive: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderColor: PROFILE_UI_COLORS.accent,
  },
  tabTextActive: {
    color: PROFILE_UI_COLORS.onAccent,
  },
  tabTextInactive: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.75,
  },
});
