import { StyleSheet, Text, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

/**
 * ボタンの右上に重ねる件数の印（届いている招待など）。0件なら何も出さない。
 * 置くボタンは position: 'relative'（既定）のままにする。読み上げはボタンの accessibilityLabel に件数を入れる
 */
export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessible={false}>
      {/* 丸の大きさは決まっているので、端末の文字の大きさの設定で数字が丸からはみ出さないようにする */}
      <Text allowFontScaling={false} style={styles.text}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: PROFILE_UI_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onPrimary,
  },
});
