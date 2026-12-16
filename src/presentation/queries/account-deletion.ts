import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accountDeletionRepository } from '@/container';
import { captureSignedInUser } from '@/presentation/stores/auth-store';

export function useRequestAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      captureSignedInUser('アカウント削除');
      return accountDeletionRepository.requestDeletion();
    },
    onSuccess: async () => {
      // 申請直後もログイン状態を保ち、ルートガードで取り消し画面へ遷移する。
      await queryClient.invalidateQueries({ queryKey: ['profiles', 'mine'] });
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
