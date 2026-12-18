import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accountDeletionRepository, authRepository, placeRepository } from '@/container';
import { captureSignedInUser } from '@/presentation/stores/auth-store';
import { useLastOpenedGroupStore } from '@/presentation/stores/last-opened-group-store';

export function useRequestAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { userId } = captureSignedInUser('アカウント削除');
      // 開発ビルドでは、ローカルの Supabase なら30日待たずにその場で削除する（ホストでは今までどおり申請になる）
      const deletedImmediately =
        __DEV__ && (await accountDeletionRepository.deleteImmediately()) === 'deleted';
      const requestedAt = deletedImmediately
        ? null
        : await accountDeletionRepository.requestDeletion();
      await Promise.allSettled([placeRepository.clearRegisteredPlaces(userId)]);
      useLastOpenedGroupStore.getState().clearUser(userId);
      // キャッシュはここでは消さない。ログアウトすると useAuthSubscription が消す。
      // 先に消すと、ログアウトまでの間にプロフィールを読み直し、削除申請中の画面に一瞬切り替わるため
      try {
        await authRepository.signOut();
      } catch (error) {
        if (deletedImmediately) throw error;
        // ログアウトできなくても申請は済んでいるので、プロフィールを読み直して削除申請中の画面に移す
        void queryClient.invalidateQueries({ queryKey: ['profiles', 'mine'] });
        throw error;
      }
      return requestedAt;
    },
  });
}

export function useCancelAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => accountDeletionRepository.cancelDeletion(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profiles', 'mine'] });
    },
  });
}
