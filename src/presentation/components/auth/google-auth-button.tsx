import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useSignInWithGoogle } from '@/presentation/queries/auth';

type GoogleAuthButtonProps = {
  /** ボタンに表示するラベル（例: 「Googleでログイン」「Googleで新規登録」） */
  label: string;
  /** 通信エラーなどで認証に失敗したときに表示するメッセージ */
  errorFallbackMessage: string;
};

/**
 * ログイン・新規登録画面で共通利用する Google 認証ボタンとエラー表示。
 * 認証できたときはルート側の振り分け（src/app/_layout.tsx）が適切な画面へ移す
 */
export function GoogleAuthButton({ label, errorFallbackMessage }: GoogleAuthButtonProps) {
  const signIn = useSignInWithGoogle();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePress = () => {
    setErrorMessage(null);
    signIn.mutate(undefined, {
      onSuccess: (result) => {
        // ブラウザを閉じたときはエラーを出さず、もう一度押せるようにするだけ
        if (!result.ok) return;
      },
      onError: () => {
        setErrorMessage(errorFallbackMessage);
      },
    });
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
        disabled={signIn.isPending}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.button,
          signIn.isPending && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        {signIn.isPending ? (
          <ActivityIndicator color={PROFILE_UI_COLORS.text} />
        ) : (
          <ThemedText style={styles.buttonText}>{label}</ThemedText>
        )}
      </Pressable>

      {errorMessage && (
        <ThemedText type="small" style={styles.error}>
          {errorMessage}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  button: {
    minHeight: 50,
    backgroundColor: PROFILE_UI_COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: Spacing.two,
  },
  buttonText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: PROFILE_UI_COLORS.error,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
