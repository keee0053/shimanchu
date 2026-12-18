import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AuthLegalNotice } from '@/presentation/components/auth/auth-legal-notice';
import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { EmailSignInForm } from '@/presentation/components/auth/email-sign-in-form';
import { GoogleAuthButton } from '@/presentation/components/auth/google-auth-button';
import { OrDivider } from '@/presentation/components/auth/or-divider';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

export default function LoginScreen() {
  return (
    <AuthScreenContainer
      title="しまんちゅ"
      tone="cream"
      titleVariant="brand"
      safeAreaEdges={['top', 'right', 'bottom', 'left']}
    >
      <View style={styles.actions}>
        {/* ローカルの Supabase では Google ログインを使えないので、開発中もメールアドレスでログインする */}
        <EmailSignInForm />

        <OrDivider color={PROFILE_UI_COLORS.textSecondary} />

        <GoogleAuthButton
          label="Googleでログイン"
          errorFallbackMessage="ログインできませんでした。通信状況を確認して、もう一度お試しください。"
        />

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

        <AuthLegalNotice timingLabel="ログイン" />
      </View>
    </AuthScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.four,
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
  pressed: {
    opacity: 0.75,
  },
});
