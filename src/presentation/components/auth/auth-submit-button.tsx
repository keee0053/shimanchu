import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthSubmitButtonProps = {
  label: string;
  onPress: () => void;
  isPending?: boolean;
  /** ほかの操作の途中などで押せないとき（送っている間でなくても押せなくする） */
  disabled?: boolean;
  /** 'cream': 固定クリーム配色（ログイン・新規登録画面向け） */
  tone?: 'default' | 'cream';
  /** 'compact': 中央寄せの固定最小幅ボタン */
  size?: 'full' | 'compact';
};

/** ログイン・新規登録・パスワード再設定のフォームを送るボタン。送っている間は押せない */
export function AuthSubmitButton({
  label,
  onPress,
  isPending = false,
  disabled = false,
  tone = 'default',
  size = 'full',
}: AuthSubmitButtonProps) {
  const theme = useTheme();
  const isCream = tone === 'cream';
  const isDisabled = isPending || disabled;
  const backgroundColor = isCream ? PROFILE_UI_COLORS.accent : theme.accent;
  const textColor = isCream ? PROFILE_UI_COLORS.onAccent : theme.onAccent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isPending }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'compact' && styles.compactButton,
        { backgroundColor },
        isDisabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {isPending ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText style={[styles.label, { color: textColor }]}>{label}</ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  compactButton: {
    minWidth: 184,
    minHeight: 46,
    alignSelf: 'center',
    paddingHorizontal: Spacing.five,
    marginTop: Spacing.one,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
