import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { IslandType } from '@/domain/entities/island';
import { ThemedText } from '@/presentation/components/themed-text';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type CurrentIslandCardProps = {
  displayedIsland: IslandType | null;
  isRefreshing: boolean;
  onRefresh: () => void;
};

/**
 * 現在の島と手動更新ボタンを表示するカード
 */
export function CurrentIslandCard({
  displayedIsland,
  isRefreshing,
  onRefresh,
}: CurrentIslandCardProps) {
  const islandInfo = displayedIsland ? ISLAND_LABELS[displayedIsland] : null;

  return (
    <View style={styles.card}>
      <View style={styles.statusTextBlock}>
        <ThemedText type="small" style={styles.label}>
          いまの場所
        </ThemedText>
        <ThemedText type="smallBold" style={styles.statusTitle}>
          {islandInfo ? islandInfo.label : '判定中…'}
        </ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={isRefreshing}
        onPress={onRefresh}
        style={({ pressed }) => [
          styles.refreshButton,
          isRefreshing && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <ThemedText type="smallBold" style={styles.refreshButtonText}>
          {isRefreshing ? '更新中…' : '更新'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three + 2,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  statusTextBlock: {
    flex: 1,
  },
  label: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 12,
  },
  statusTitle: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 18,
    marginTop: 2,
  },
  refreshButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  refreshButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
