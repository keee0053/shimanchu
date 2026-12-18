import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PLACE_RADIUS_OPTIONS, type PlaceRadius } from '@/domain/entities/island';
import { ThemedText } from '@/presentation/components/themed-text';
import { PLACE_RADIUS_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type PlaceRadiusSelectorProps = {
  selectedRadius: PlaceRadius;
  onSelect: (radius: PlaceRadius) => void;
};

/**
 * 登録場所の判定半径（100m / 200m / 500m）を選択するセクション
 */
export function PlaceRadiusSelector({ selectedRadius, onSelect }: PlaceRadiusSelectorProps) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" style={styles.sectionLabel}>
        範囲
      </ThemedText>
      <View style={styles.radiusRow}>
        {PLACE_RADIUS_OPTIONS.map((option) => {
          const selected = option === selectedRadius;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(option)}
              style={({ pressed }) => [
                styles.radiusButton,
                selected && styles.radiusButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText
                type="smallBold"
                style={selected ? styles.radiusTextActive : styles.radiusTextInactive}
              >
                {PLACE_RADIUS_LABELS[option].label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  sectionLabel: {
    color: PROFILE_UI_COLORS.text,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  radiusButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1.5,
    borderColor: PROFILE_UI_COLORS.border,
  },
  radiusButtonActive: {
    borderColor: PROFILE_UI_COLORS.accent,
    backgroundColor: PROFILE_UI_COLORS.accentFill,
  },
  radiusTextActive: {
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  radiusTextInactive: {
    color: PROFILE_UI_COLORS.text,
  },
  pressed: {
    opacity: 0.75,
  },
});
