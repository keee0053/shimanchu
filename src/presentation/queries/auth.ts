import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authRepository } from '@/container';

/** Google アカウントでログインする */
export function useSignInWithGoogle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authRepository.signInWithGoogle(),
    onSuccess: (result) => {
      // 前にログインしていた人のデータが残らないよう、キャッシュを空にする
      if (result.ok) queryClient.clear();
    },
  });
}

/** メールアドレスとパスワードでログインする（開発ビルドで、ローカルの Supabase のテストユーザーに使う） */
export function useSignInWithPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      authRepository.signInWithPassword(input.email, input.password),
    onSuccess: () => {
      // 前にログインしていた人のデータが残らないよう、キャッシュを空にする
      queryClient.clear();
    },
  });
}
