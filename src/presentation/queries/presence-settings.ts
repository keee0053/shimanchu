import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { presenceSettingsRepository } from '@/container';
import type { PresenceSettings } from '@/domain/entities/presence-settings';
import { captureSignedInUser, useAuthStore } from '@/presentation/stores/auth-store';

// TODO(#14 / #34): 友達の追加・削除やメンバー変更のフックを足すときは、このキー（all / mine）を export して無効化する
const presenceSettingsKeys = {
  all: ['presence-settings'] as const,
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

function updateFriendShareInCache(
  prev: PresenceSettings | undefined,
  friendId: string,
  sharePresence: boolean,
): PresenceSettings | undefined {
  if (!prev) return prev;
  return {
    ...prev,
    friends: prev.friends.map((friend) =>
      friend.userId === friendId ? { ...friend, sharePresence } : friend,
    ),
  };
}

function updateNonFriendOverrideInCache(
  prev: PresenceSettings | undefined,
  targetUserId: string,
  visible: boolean | null,
): PresenceSettings | undefined {
  if (!prev) return prev;
  return {
    ...prev,
    nonFriendMembers: prev.nonFriendMembers.map((member) =>
      member.userId === targetUserId ? { ...member, overrideVisible: visible } : member,
    ),
  };
}

/** 友達ごとの島の公開設定（friendships.share_presence）を切り替える */
export function useUpdateFriendSharePresence() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async ({ friendId, sharePresence }) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await queryClient.cancelQueries({ queryKey: presenceSettingsKeys.mine(userId) });
      const prev = queryClient.getQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId));
      const previousSharePresence = prev?.friends.find(
        (friend) => friend.userId === friendId,
      )?.sharePresence;

      if (isSameUser()) {
        queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (current) =>
          updateFriendShareInCache(current, friendId, sharePresence),
        );
      }

      return { userId, isSameUser, previousSharePresence };
    },
    mutationFn: async (input: { friendId: string; sharePresence: boolean }) => {
      const { userId } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateFriendSharePresence(
        userId,
        input.friendId,
        input.sharePresence,
      );
    },
    onError: (_error, { friendId }, context) => {
      if (!context || !context.isSameUser() || context.previousSharePresence === undefined) return;
      const previousSharePresence = context.previousSharePresence;
      queryClient.setQueryData<PresenceSettings>(
        presenceSettingsKeys.mine(context.userId),
        (current) => updateFriendShareInCache(current, friendId, previousSharePresence),
      );
    },
    onSettled: (_data, _error, _variables, context) => {
      if (!context || !context.isSameUser()) return;
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(context.userId) });
    },
  });
}

/** 友達ではないグループメンバー全体への公開設定を更新する */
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

/** 友達ではないメンバー1人ずつの上書き設定を更新する（null で全体の設定に戻す） */
export function useUpdateNonFriendOverride() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async ({ targetUserId, visible }) => {
      const { userId, isSameUser } = captureSignedInUser('島の公開設定の更新');
      await queryClient.cancelQueries({ queryKey: presenceSettingsKeys.mine(userId) });
      const prev = queryClient.getQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId));
      const previousOverrideVisible = prev?.nonFriendMembers.find(
        (member) => member.userId === targetUserId,
      )?.overrideVisible;

      if (isSameUser()) {
        queryClient.setQueryData<PresenceSettings>(presenceSettingsKeys.mine(userId), (current) =>
          updateNonFriendOverrideInCache(current, targetUserId, visible),
        );
      }

      return { userId, isSameUser, previousOverrideVisible };
    },
    mutationFn: async (input: { targetUserId: string; visible: boolean | null }) => {
      const { userId } = captureSignedInUser('島の公開設定の更新');
      await presenceSettingsRepository.updateNonFriendOverride(
        userId,
        input.targetUserId,
        input.visible,
      );
    },
    onError: (_error, { targetUserId }, context) => {
      if (!context || !context.isSameUser() || context.previousOverrideVisible === undefined) {
        return;
      }
      const previousOverrideVisible = context.previousOverrideVisible;
      queryClient.setQueryData<PresenceSettings>(
        presenceSettingsKeys.mine(context.userId),
        (current) => updateNonFriendOverrideInCache(current, targetUserId, previousOverrideVisible),
      );
    },
    onSettled: (_data, _error, _variables, context) => {
      if (!context || !context.isSameUser()) return;
      void queryClient.invalidateQueries({ queryKey: presenceSettingsKeys.mine(context.userId) });
    },
  });
}
