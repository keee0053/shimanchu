import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

type CountBadgeProps = {
  count: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * ボタン右上に重ねる未読・件数バッジ（#211・#212）。0件なら何も出さない。
 * 件数は親の Pressable の accessibilityLabel に含めるため、バッジ自体は読み上げ対象から外す
 */
export function CountBadge({ count, style }: CountBadgeProps) {
  if (count <= 0) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, style]}
    >
      {/* 丸の大きさは決まっているので、端末の文字の大きさの設定で数字が丸からはみ出さないようにする */}
      <Text allowFontScaling={false} style={styles.badgeText}>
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
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
  },
});
