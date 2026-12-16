import { useLocalSearchParams } from 'expo-router';

import { AuthScreenContainer } from '@/presentation/components/auth/auth-screen-container';
import { VerificationCodeForm } from '@/presentation/components/auth/verification-code-form';
import { StateMessage } from '@/presentation/components/state-message';
import { useResendSignUpCode, useVerifySignUpCode } from '@/presentation/queries/auth';

/** メールアドレスでの新規登録の確認。コードが正しければログインし、画面の振り分けが初回設定へ移す */
export default function EmailVerifyScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const verify = useVerifySignUpCode();
  const resend = useResendSignUpCode();

  if (!email) {
    return (
      <StateMessage message="メールアドレスがわかりません。新規登録からやり直してください。" />
    );
  }

  return (
    <AuthScreenContainer title="メールアドレスの確認">
      <VerificationCodeForm
        email={email}
        submitLabel="確認して次へ"
        onVerify={(code) => verify.mutateAsync({ email, code })}
        onResend={() => resend.mutateAsync(email)}
      />
    </AuthScreenContainer>
  );
}
