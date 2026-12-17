import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { presenceSettingsRepository } from '@/container';
import type { PresenceSettings } from '@/domain/entities/presence-settings';
import { captureSignedInUser, useAuthStore } from '@/presentation/stores/auth-store';

const presenceSettingsKeys = {
  all: ['presence-settings'] as const,
  mine: (userId: string) => ['presence-settings', userId] as const,
};

/** 島の公開設定（友達全員・友達ではないメンバー全員）を取得する。ログインしていないときは取得しない */
export function usePresenceSettings() {
  const userId = useAuthStore((s) => s.userId);
  return useQuery<PresenceSettings>({
    queryKey: presenceSettingsKeys.mine(userId ?? ''),
    queryFn: userId ? () => presenceSettingsRepository.findSettings() : skipToken,
  });
}

/** 友達全員への島の公開設定を更新する */
export function useUpdateShareWithFriends() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async (shareWithFriends: boolean) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await queryClient.cancelQueries({ queryKey: presenceSettingsKeys.mine(userId) });
      const prev = queryClient.getQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId));
      const previousShareWithFriends = prev?.shareWithFriends;

      if (isSameUser()) {
        queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (current) =>
          current ? { ...current, shareWithFriends } : current,
        );
      }

      return { userId, isSameUser, previousShareWithFriends };
    },
    mutationFn: async (shareWithFriends: boolean) => {
      const { userId } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateShareWithFriends(userId, shareWithFriends);
    },
    onError: (_error, _variables, context) => {
      if (!context || !context.isSameUser() || context.previousShareWithFriends === undefined) {
        return;
      }
      const previousShareWithFriends = context.previousShareWithFriends;
      queryClient.setQueryData<PresenceSettings>(
        presenceSettingsKeys.mine(context.userId),
        (current) =>
          current ? { ...current, shareWithFriends: previousShareWithFriends } : current,
      );
    },
    onSettled: (_data, _error, _variables, context) => {
      if (!context || !context.isSameUser()) return;
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(context.userId) });
    },
  });
}

/** 友達ではないグループメンバー全員への公開設定を更新する */
export function useUpdateShareWithNonFriends() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async (shareWithNonFriends: boolean) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await queryClient.cancelQueries({ queryKey: presenceSettingsKeys.mine(userId) });
      const prev = queryClient.getQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId));
      const previousShareWithNonFriends = prev?.shareWithNonFriends;

      if (isSameUser()) {
        queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (current) =>
          current ? { ...current, shareWithNonFriends } : current,
        );
      }

      return { userId, isSameUser, previousShareWithNonFriends };
    },
    mutationFn: async (shareWithNonFriends: boolean) => {
      const { userId } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateShareWithNonFriends(userId, shareWithNonFriends);
    },
    onError: (_error, _variables, context) => {
      if (!context || !context.isSameUser() || context.previousShareWithNonFriends === undefined) {
        return;
      }
      const previousShareWithNonFriends = context.previousShareWithNonFriends;
      queryClient.setQueryData<PresenceSettings>(
        presenceSettingsKeys.mine(context.userId),
        (current) =>
          current ? { ...current, shareWithNonFriends: previousShareWithNonFriends } : current,
      );
    },
    onSettled: (_data, _error, _variables, context) => {
      if (!context || !context.isSameUser()) return;
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(context.userId) });
    },
  });
}
