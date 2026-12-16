import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmailSignUpForm } from '@/presentation/components/auth/email-sign-up-form';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useSignInWithGoogle } from '@/presentation/queries/auth';

export default function SignupScreen() {
  const theme = useTheme();
  const signIn = useSignInWithGoogle();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = () => {
    setErrorMessage(null);
    signIn.mutate(undefined, {
      onSuccess: (result) => {
        // 閉じたときはエラーを出さず、もう一度押せるようにするだけ
        // 認証できたら src/app/_layout.tsx が未登録なら初回設定へ、既存アカウントならそのままホームへ移す
        if (!result.ok) return;
      },
      onError: () => {
        setErrorMessage('新規登録できませんでした。通信状況を確認して、もう一度お試しください。');
      },
    });
  };

  const handleBackToLogin = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/login');
  };

  return (
    <ThemedView style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={['bottom']} style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.heading}>
              <ThemedText type="subtitle">しまんちゅを始める</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                {
                  'メールアドレスか Google で登録したあと、利用規約への同意・プロフィール・アバター設定に進みます。Google で登録済みの場合はそのままホームに進みます。'
                }
              </ThemedText>
            </View>

            <View style={styles.actions}>
              {/* ローカルの Supabase では Google ログインを使えないので、開発中の登録の確認もメールアドレスで行う */}
              <EmailSignUpForm />

              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: theme.textSecondary }]} />
                <ThemedText type="small" themeColor="textSecondary">
                  または
                </ThemedText>
                <View style={[styles.dividerLine, { backgroundColor: theme.textSecondary }]} />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
                disabled={signIn.isPending}
                onPress={handleSignUp}
                style={({ pressed }) => [
                  styles.googleButton,
                  { backgroundColor: theme.field },
                  signIn.isPending && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                {signIn.isPending ? (
                  <ActivityIndicator color={theme.text} />
                ) : (
                  <ThemedText type="smallBold">Googleで新規登録</ThemedText>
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
                をご確認ください。同意は、認証のあとの初回設定で確認します。
              </ThemedText>

              <View style={styles.loginRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  すでにアカウントをお持ちの方は
                </ThemedText>
                <Pressable
                  accessibilityRole="link"
                  onPress={handleBackToLogin}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <ThemedText type="smallBold" style={styles.link}>
                    ログインへ戻る
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </ScrollView>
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
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  heading: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.five,
  },
  actions: {
    gap: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  googleButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
    paddingTop: Spacing.two,
  },
});
