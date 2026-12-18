import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import type { PlaceMapPickerProps } from './place-map-picker-types';

/**
 * Web 向けの簡易案内（react-native-maps は iOS / Android のみ対応）
 */
export function PlaceMapPicker(_props: PlaceMapPickerProps) {
  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.text}>
        地図は iOS・Android アプリで利用できます
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  text: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
});
