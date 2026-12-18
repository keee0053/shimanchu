import { Link } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type AuthLegalNoticeProps = {
  /** 「同意は、○○のあとの初回設定で確認します。」に入る文言（例: 「ログイン」「認証」） */
  timingLabel: string;
};

/** ログイン・新規登録画面で共通利用する、利用規約とプライバシーポリシーへの案内 */
export function AuthLegalNotice({ timingLabel }: AuthLegalNoticeProps) {
  return (
    <ThemedText style={styles.legalText}>
      ご利用の前に、
      <Link href="/onboarding/terms" style={styles.link}>
        利用規約
      </Link>
      と
      <Link href="/onboarding/privacy" style={styles.link}>
        プライバシーポリシー
      </Link>
      をご確認ください。同意は、{timingLabel}のあとの初回設定で確認します。
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  legalText: {
    fontSize: 12,
    lineHeight: 19,
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
    paddingTop: Spacing.two,
  },
  link: {
    color: PROFILE_UI_COLORS.accentMutedText,
    textDecorationLine: 'underline',
  },
});
