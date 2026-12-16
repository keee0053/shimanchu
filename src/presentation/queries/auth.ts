import { useMutation } from '@tanstack/react-query';

import { authRepository, placeRepository } from '@/container';
import { useLastOpenedGroupStore } from '@/presentation/stores/last-opened-group-store';
import { usePasswordRecoveryStore } from '@/presentation/stores/password-recovery-store';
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

/** メールアドレスとパスワードでログインする */
export function useSignInWithPassword() {
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      authRepository.signInWithPassword(input.email, input.password),
  });
}

/** メールアドレスとパスワードで新規登録し、確認コードをメールで送る */
export function useSignUpWithEmail() {
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      authRepository.signUpWithEmail(input.email, input.password),
  });
}

/** 新規登録の確認コードを確かめる。正しければログインし、画面の振り分けが初回設定へ移す */
export function useVerifySignUpCode() {
  return useMutation({
    mutationFn: (input: { email: string; code: string }) =>
      authRepository.verifySignUpCode(input.email, input.code),
  });
}

/** 新規登録の確認コードをもう一度送る */
export function useResendSignUpCode() {
  return useMutation({
    mutationFn: (email: string) => authRepository.resendSignUpCode(email),
  });
}

/** パスワードの再設定の確認コードを送る */
export function useSendPasswordResetCode() {
  return useMutation({
    mutationFn: (email: string) => authRepository.sendPasswordResetCode(email),
  });
}

/**
 * パスワードの再設定の確認コードを確かめる。正しければログインし、新しいパスワードの画面に移る。
 * ログインした通知より先に再設定中にしておかないと、画面の振り分けがホームや初回設定へ移してしまう
 */
export function useVerifyPasswordResetCode() {
  return useMutation({
    mutationFn: async (input: { email: string; code: string }) => {
      const { startRecovery, endRecovery } = usePasswordRecoveryStore.getState();
      startRecovery();
      try {
        const result = await authRepository.verifyPasswordResetCode(input.email, input.code);
        if (!result.ok) endRecovery();
        return result;
      } catch (error) {
        endRecovery();
        throw error;
      }
    },
  });
}

/** パスワードの再設定で、新しいパスワードを決める。決めたら再設定を終え、画面の振り分けが普段の画面へ移す */
export function useUpdatePassword() {
  return useMutation({
    mutationFn: async (password: string) => {
      const result = await authRepository.updatePassword(password);
      if (result.ok) usePasswordRecoveryStore.getState().endRecovery();
      return result;
    },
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
      usePasswordRecoveryStore.getState().endRecovery();
      await authRepository.signOut();
    },
  });
}
