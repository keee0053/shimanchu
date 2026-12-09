import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { presenceSettingsRepository } from '@/container';
import type { PresenceSettings } from '@/domain/entities/presence-settings';
import { captureSignedInUser, useAuthStore } from '@/presentation/stores/auth-store';

const presenceSettingsKeys = {
  mine: (userId: string) => ['presence-settings', userId] as const,
};

/** 島の公開設定一式を取得する。ログインしていないときは取得しない */
export function usePresenceSettings() {
  const userId = useAuthStore((s) => s.userId);
  return useQuery<PresenceSettings>({
    queryKey: presenceSettingsKeys.mine(userId ?? ''),
    queryFn: userId ? () => presenceSettingsRepository.findSettings() : skipToken,
  });
}

/** 友達ごとの島の公開設定（friendships.share_presence）を切り替える */
export function useUpdateFriendSharePresence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { friendId: string; sharePresence: boolean }) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateFriendSharePresence(
        userId,
        input.friendId,
        input.sharePresence,
      );
      return { userId, isSameUser, ...input };
    },
    onSuccess: ({ userId, isSameUser, friendId, sharePresence }) => {
      if (!isSameUser()) return;
      queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (prev) =>
        prev
          ? {
              ...prev,
              friends: prev.friends.map((friend) =>
                friend.userId === friendId ? { ...friend, sharePresence } : friend,
              ),
            }
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(userId) });
    },
  });
}

/** 友達ではないグループメンバー全体への公開設定を更新する */
export function useUpdateShareWithNonFriends() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shareWithNonFriends: boolean) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateShareWithNonFriends(userId, shareWithNonFriends);
      return { userId, isSameUser, shareWithNonFriends };
    },
    onSuccess: ({ userId, isSameUser, shareWithNonFriends }) => {
      if (!isSameUser()) return;
      queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (prev) =>
        prev ? { ...prev, shareWithNonFriends } : prev,
      );
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(userId) });
    },
  });
}

/** 友達ではないメンバー1人ずつの上書き設定を更新する（null で全体の設定に戻す） */
export function useUpdateNonFriendOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { targetUserId: string; visible: boolean | null }) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateNonFriendOverride(
        userId,
        input.targetUserId,
        input.visible,
      );
      return { userId, isSameUser, ...input };
    },
    onSuccess: ({ userId, isSameUser, targetUserId, visible }) => {
      if (!isSameUser()) return;
      queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (prev) =>
        prev
          ? {
              ...prev,
              nonFriendMembers: prev.nonFriendMembers.map((member) =>
                member.userId === targetUserId ? { ...member, overrideVisible: visible } : member,
              ),
            }
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(userId) });
    },
  });
}
