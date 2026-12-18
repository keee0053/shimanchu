import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import type { PlaceMapPickerProps } from './place-map-picker-types';

/**
 * iOS 以外（Android / Web）向けの簡易案内
 */
export function PlaceMapPicker(_props: PlaceMapPickerProps) {
  const isAndroid = Platform.OS === 'android';

  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.text}>
        {isAndroid ? '地図は準備中です（現在地から登録できます）' : '地図は iOS のみ対応しています'}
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
