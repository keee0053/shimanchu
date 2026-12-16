import { Link, type Href } from 'expo-router';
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

import { EmailSignInForm } from '@/presentation/components/auth/email-sign-in-form';
import { OrDivider } from '@/presentation/components/auth/or-divider';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useSignInWithGoogle } from '@/presentation/queries/auth';

export default function LoginScreen() {
  const theme = useTheme();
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
    <ThemedView style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.container}>
          {/* メールアドレスのフォームで縦に長くなるので、スクロールできるようにする */}
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.heading}>
              <ThemedText type="subtitle">しまんちゅ</ThemedText>
            </View>

            <View style={styles.actions}>
              {/* ローカルの Supabase では Google ログインを使えないので、開発中もメールアドレスでログインする */}
              <EmailSignInForm />

              <OrDivider />

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: signIn.isPending, busy: signIn.isPending }}
                disabled={signIn.isPending}
                onPress={handleSignIn}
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
                  <ThemedText type="smallBold">Googleでログイン</ThemedText>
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

              <View style={styles.signupRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  はじめての方は
                </ThemedText>
                <Link href={'/signup' as Href} asChild>
                  <Pressable
                    accessibilityRole="link"
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <ThemedText type="smallBold" style={styles.link}>
                      新規登録はこちら
                    </ThemedText>
                  </Pressable>
                </Link>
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
  // デザインどおり、アプリ名を上に、入力とボタンをその下に並べる
  heading: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.six,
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
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
    paddingTop: Spacing.two,
  },
});
