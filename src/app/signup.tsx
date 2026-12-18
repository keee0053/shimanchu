import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthLegalNotice } from '@/presentation/components/auth/auth-legal-notice';
import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { EmailSignUpForm } from '@/presentation/components/auth/email-sign-up-form';
import { GoogleAuthButton } from '@/presentation/components/auth/google-auth-button';
import { OrDivider } from '@/presentation/components/auth/or-divider';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

export default function SignupScreen() {
  const handleBackToLogin = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/login');
  };

  return (
    <AuthScreenContainer
      title="しまんちゅを始める"
      description="メールアドレスか Google で登録したあと、利用規約への同意・プロフィール・アバター設定に進みます。Google で登録済みの場合はそのままホームに進みます。"
      tone="cream"
    >
      <View style={styles.actions}>
        {/* ローカルの Supabase では Google ログインを使えないので、開発中の登録の確認もメールアドレスで行う */}
        <EmailSignUpForm />

        <OrDivider color={PROFILE_UI_COLORS.textSecondary} />

        <GoogleAuthButton
          label="Googleで新規登録"
          errorFallbackMessage="新規登録できませんでした。通信状況を確認して、もう一度お試しください。"
        />

        <AuthLegalNotice timingLabel="認証" />

        <View style={styles.loginRow}>
          <ThemedText type="small" style={styles.loginCaption}>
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
    </AuthScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.four,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
    paddingTop: Spacing.two,
  },
  loginCaption: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  link: {
    color: PROFILE_UI_COLORS.accentMutedText,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.75,
  },
});
