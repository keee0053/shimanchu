import { type Href, Link, router, Stack } from 'expo-router';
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
import Svg, { Path } from 'react-native-svg';

import { EmailSignInForm } from '@/presentation/components/auth/email-sign-in-form';
import { OrDivider } from '@/presentation/components/auth/or-divider';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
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
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.flex}>
          {/* メールアドレスのフォームで縦に長くなるので、スクロールできるようにする */}
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.heading}>
              <ThemedText style={styles.appTitle}>しまんちゅ</ThemedText>
            </View>

            <View style={styles.actions}>
              {/* ローカルの Supabase では Google ログインを使えないので、開発中もメールアドレスでログインする */}
              <EmailSignInForm />

              <OrDivider color={PROFILE_UI_COLORS.textSecondary} />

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
                  <ActivityIndicator color={PROFILE_UI_COLORS.text} />
                ) : (
                  <ThemedText style={styles.googleButtonText}>Googleでログイン</ThemedText>
                )}
              </Pressable>

              {errorMessage && (
                <ThemedText type="small" style={[styles.error, styles.centerText]}>
                  {errorMessage}
                </ThemedText>
              )}

              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/signup' as Href)}
                style={({ pressed }) => [styles.signupLink, pressed && styles.pressed]}
              >
                <ThemedText style={styles.signupLinkText}>はじめての方はこちら</ThemedText>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M9 6l6 6-6 6"
                    stroke={PROFILE_UI_COLORS.text}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Pressable>

              <ThemedText style={[styles.legalText, styles.centerText]}>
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
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four + 4,
    paddingBottom: Spacing.five,
  },
  // デザインどおり、アプリ名を上に、入力とボタンをその下に並べる
  heading: {
    alignItems: 'center',
    paddingTop: Spacing.six,
    paddingBottom: Spacing.five,
  },
  appTitle: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: 3,
    color: PROFILE_UI_COLORS.text,
  },
  actions: {
    gap: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  googleButton: {
    minHeight: 50,
    backgroundColor: PROFILE_UI_COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: Spacing.two,
  },
  googleButtonText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: PROFILE_UI_COLORS.error,
  },
  signupLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Spacing.two + 4,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  signupLinkText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  legalText: {
    fontSize: 12,
    lineHeight: 19,
    color: PROFILE_UI_COLORS.textSecondary,
    paddingTop: Spacing.two,
  },
  link: {
    color: PROFILE_UI_COLORS.accent,
    textDecorationLine: 'underline',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
