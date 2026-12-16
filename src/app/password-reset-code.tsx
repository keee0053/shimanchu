import { useLocalSearchParams } from 'expo-router';

import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { VerificationCodeForm } from '@/presentation/components/auth/verification-code-form';
import { StateMessage } from '@/presentation/components/state-message';
import { useSendPasswordResetCode, useVerifyPasswordResetCode } from '@/presentation/queries/auth';

/**
 * パスワードの再設定の確認コードの入力。コードが正しければログインし、
 * 画面の振り分け（src/app/_layout.tsx）が新しいパスワードの画面へ移す
 */
export default function PasswordResetCodeScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const verify = useVerifyPasswordResetCode();
  const resend = useSendPasswordResetCode();

  if (!email) {
    return (
      <StateMessage message="メールアドレスがわかりません。パスワードの再設定からやり直してください。" />
    );
  }

  return (
    <AuthScreenContainer title="確認コードの入力">
      <VerificationCodeForm
        email={email}
        submitLabel="確認して次へ"
        onVerify={(code) => verify.mutateAsync({ email, code })}
        onResend={() => resend.mutateAsync(email)}
      />
    </AuthScreenContainer>
  );
}
