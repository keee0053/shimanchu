import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthSubmitButtonProps = {
  label: string;
  onPress: () => void;
  isPending?: boolean;
  /** ほかの操作の途中などで押せないとき（送っている間でなくても押せなくする） */
  disabled?: boolean;
};

/** ログイン・新規登録・パスワード再設定のフォームを送るボタン。送っている間は押せない */
export function AuthSubmitButton({
  label,
  onPress,
  isPending = false,
  disabled = false,
}: AuthSubmitButtonProps) {
  const theme = useTheme();
  const isDisabled = isPending || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isPending }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.accent },
        isDisabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {isPending ? (
        <ActivityIndicator color={theme.onAccent} />
      ) : (
        <ThemedText themeColor="onAccent" style={styles.label}>
          {label}
        </ThemedText>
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
  label: {
    fontWeight: 700,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
