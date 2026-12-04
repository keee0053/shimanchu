import { useMutation } from '@tanstack/react-query';

import { authRepository } from '@/container';

// 前にログインしていた人のデータは、ログイン中の人が替わったときに useAuthSubscription がキャッシュから消す。
// ここでは消さない（ログイン直後に始まったプロフィールの取得までキャッシュから消え、読み込み中のまま止まるため）

/** Google アカウントでログインする */
export function useSignInWithGoogle() {
  return useMutation({
    mutationFn: () => authRepository.signInWithGoogle(),
  });
}

/** メールアドレスとパスワードでログインする（開発ビルドで、ローカルの Supabase のテストユーザーに使う） */
export function useSignInWithPassword() {
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      authRepository.signInWithPassword(input.email, input.password),
  });
}
