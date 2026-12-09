import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accountDeletionRepository, authRepository, placeRepository } from '@/container';
import { captureSignedInUser } from '@/presentation/stores/auth-store';
import { useLastOpenedGroupStore } from '@/presentation/stores/last-opened-group-store';

export function useRequestAccountDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { userId } = captureSignedInUser('アカウント削除');
      const requestedAt = await accountDeletionRepository.requestDeletion();
      await Promise.allSettled([placeRepository.clearRegisteredPlaces(userId)]);
      useLastOpenedGroupStore.getState().clearUser(userId);
      queryClient.clear();
      await authRepository.signOut();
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
