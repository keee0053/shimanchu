import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type NoticeBoxProps = {
  message: string;
};

/**
 * 場所登録画面の案内・注意メッセージを表示するボックス
 */
export function NoticeBox({ message }: NoticeBoxProps) {
  return (
    <View style={styles.noticeBox}>
      <ThemedText type="small" style={styles.noticeText}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  noticeBox: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    padding: Spacing.three,
    borderRadius: 14,
  },
  noticeText: {
    color: PROFILE_UI_COLORS.text,
  },
});
