import { useMutation } from '@tanstack/react-query';

import { authRepository, placeRepository } from '@/container';
import { useLastOpenedGroupStore } from '@/presentation/stores/last-opened-group-store';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';
import { captureSignedInUser } from '@/presentation/stores/auth-store';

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

/** ログアウトし、ユーザーの端末内データと認証セッションを消す */
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      const { userId } = captureSignedInUser('ログアウト');
      if (userId) {
        await placeRepository.clearRegisteredPlaces(userId);
        useLastOpenedGroupStore.getState().clearUser(userId);
      }
      useRegistrationDraftStore.getState().clearDraft();
      await authRepository.signOut();
    },
  });
}
