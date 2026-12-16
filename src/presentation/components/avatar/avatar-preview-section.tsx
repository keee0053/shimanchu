import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AvatarConfig, AvatarPreviewMode } from '@/domain/entities/avatar';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

import { AvatarPixelCanvas } from './avatar-pixel-canvas';

interface AvatarPreviewSectionProps {
  config: AvatarConfig;
  mode: AvatarPreviewMode;
  onModeChange: (mode: AvatarPreviewMode) => void;
}

/**
 * アバターのプレビュー表示と状態切り替え（立ち姿 / 浮き輪姿）を行うセクション
 */
export function AvatarPreviewSection({ config, mode, onModeChange }: AvatarPreviewSectionProps) {
  const isDrifting = mode === 'drifting';

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.canvasWrapper}>
          <AvatarPixelCanvas config={config} mode={mode} size={108} />
        </View>

        <View style={styles.toggleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="通常の姿に切り替え"
            accessibilityState={{ selected: !isDrifting }}
            style={[styles.toggleButton, !isDrifting && styles.toggleButtonActive]}
            onPress={() => onModeChange('standing')}
          >
            <ThemedText
              style={[styles.toggleButtonText, !isDrifting && styles.toggleButtonTextActive]}
            >
              立ち姿
            </ThemedText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="漂流姿（浮き輪）に切り替え"
            accessibilityState={{ selected: isDrifting }}
            style={[styles.toggleButton, isDrifting && styles.toggleButtonActive]}
            onPress={() => onModeChange('drifting')}
          >
            <ThemedText
              style={[styles.toggleButtonText, isDrifting && styles.toggleButtonTextActive]}
            >
              浮き輪姿
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  card: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: PROFILE_UI_COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    minHeight: 268,
  },
  canvasWrapper: {
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 999,
    padding: 3,
    marginTop: 8,
    gap: 4,
  },
  toggleButton: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  toggleButtonActive: {
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  toggleButtonTextActive: {
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onAccent,
  },
});
