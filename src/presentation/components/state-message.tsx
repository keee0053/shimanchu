import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type StateMessageProps = {
  /** 省略すると読み込み中の表示にする */
  message?: string;
  action?: { label: string; onPress: () => void };
};

/** 読み込み中・エラー・データがないときに、画面の中央に出すメッセージ */
export function StateMessage({ message, action }: StateMessageProps) {
  return (
    <View style={styles.container}>
      {message ? (
        <Text style={styles.message}>{message}</Text>
      ) : (
        <ActivityIndicator size="large" color={PROFILE_UI_COLORS.accentMutedText} />
      )}
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  message: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
    textAlign: 'center',
  },
  button: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: Spacing.two + 4,
    paddingHorizontal: Spacing.four,
    borderRadius: 12,
  },
  buttonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  pressed: {
    opacity: 0.75,
  },
});
