import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DevLoginForm } from '@/presentation/components/auth/dev-login-form';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useSignInWithGoogle } from '@/presentation/queries/auth';

export default function LoginScreen() {
  const signIn = useSignInWithGoogle();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = () => {
    setErrorMessage(null);
    signIn.mutate(undefined, {
      onSuccess: (result) => {
        // 閉じたときはエラーを出さず、もう一度押せるようにするだけ
        // ログインできたときは、画面の振り分け（src/app/_layout.tsx）が初回設定かホームへ移す
        if (!result.ok) return;
      },
      onError: () => {
        setErrorMessage('ログインできませんでした。通信状況を確認して、もう一度お試しください。');
      },
    });
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.heading}>
            <ThemedText type="title">しまんちゅ</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.centerText}>
              友達のアバターが、それぞれの島で暮らしています
            </ThemedText>
          </View>

          <View style={styles.actions}>
            {/* ローカルの Supabase では Google ログインを使えないので、開発ビルドではテストユーザーでもログインできるようにする */}
            {__DEV__ && <DevLoginForm />}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
              disabled={signIn.isPending}
              onPress={handleSignIn}
              style={({ pressed }) => [
                styles.googleButton,
                signIn.isPending && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {signIn.isPending ? (
                <ActivityIndicator color="#1F1F1F" />
              ) : (
                <ThemedText style={styles.googleButtonText}>Google で続ける</ThemedText>
              )}
            </Pressable>

            {errorMessage && (
              <ThemedText type="small" style={[styles.error, styles.centerText]}>
                {errorMessage}
              </ThemedText>
            )}

            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              ご利用の前に、
              <Link href="/onboarding/terms" style={styles.link}>
                利用規約
              </Link>
              と
              <Link href="/onboarding/privacy" style={styles.link}>
                プライバシーポリシー
              </Link>
              をご確認ください。同意は、ログインのあとの初回設定で確認します。
            </ThemedText>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタン・エラー色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Spacing.four,
  },
  heading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  actions: {
    gap: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
  googleButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#747775',
    backgroundColor: '#FFFFFF',
  },
  googleButtonText: {
    color: '#1F1F1F',
    fontWeight: 700,
  },
  error: {
    color: '#DC2626',
  },
  link: {
    color: '#0284C7',
    textDecorationLine: 'underline',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
