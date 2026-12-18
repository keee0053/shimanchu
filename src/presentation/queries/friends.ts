import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { friendRepository } from '@/container';

import { profileKeys } from './profiles';

const friendKeys = {
  all: () => ['friends'] as const,
  mine: () => ['friends', 'mine'] as const,
  received: () => ['friends', 'requests', 'received'] as const,
  sent: () => ['friends', 'requests', 'sent'] as const,
};

/** 自分の友達 */
export function useMyFriends({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: friendKeys.mine(),
    queryFn: () => friendRepository.findMine(),
    enabled,
  });
}

/** 自分に届いている友達申請 */
export function useReceivedFriendRequests() {
  return useQuery({
    queryKey: friendKeys.received(),
    queryFn: () => friendRepository.findReceivedRequests(),
  });
}

/** 自分が送った友達申請 */
export function useSentFriendRequests() {
  return useQuery({
    queryKey: friendKeys.sent(),
    queryFn: () => friendRepository.findSentRequests(),
  });
}

/** 公開 ID で人を探す（検索ボタンを押したときだけ探すので mutation にする） */
export function useFindUserByPublicId() {
  return useMutation({
    mutationFn: (publicId: string) => friendRepository.findByPublicId(publicId),
  });
}

/** 友達申請を送る。相手からも届いていれば、その場で友達になる */
export function useSendFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (recipientId: string) => friendRepository.sendRequest(recipientId),
    onSettled: (_result, _error, recipientId) =>
      invalidateAfterFriendChange(queryClient, recipientId),
  });
}

/** 届いた申請を承認する */
export function useAcceptFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: { id: string; requesterId: string }) =>
      friendRepository.acceptRequest(request.id),
    onSettled: (_result, _error, request) =>
      invalidateAfterFriendChange(queryClient, request.requesterId),
  });
}

/** 届いた申請を拒否する（送った人には伝わらない） */
export function useRejectFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => friendRepository.rejectRequest(requestId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: friendKeys.received() }),
  });
}

/** 送った申請を取り消す */
export function useCancelFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => friendRepository.cancelRequest(requestId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: friendKeys.sent() }),
  });
}

/** 友達をやめる */
export function useRemoveFriend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (target: { friendId: string; createdAt: string }) =>
      friendRepository.remove(target.friendId, target.createdAt),
    onSettled: (_result, _error, target) =>
      invalidateAfterFriendChange(queryClient, target.friendId),
  });
}

/**
 * 友達になった・やめたあとに、友達かどうかで中身が変わるものを読み直す。
 * 友達一覧・申請のほか、グループの招待の候補（友達・友達の友達）、グループのメンバーの島の見え方、
 * 友達ごとの公開設定、相手のプロフィール（友達だけ読める項目）が変わる
 */
function invalidateAfterFriendChange(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: friendKeys.all() }),
    queryClient.invalidateQueries({ queryKey: ['groupInvitations'] }),
    queryClient.invalidateQueries({ queryKey: ['groups'] }),
    queryClient.invalidateQueries({ queryKey: ['presence-settings'] }),
    queryClient.invalidateQueries({ queryKey: profileKeys.byUserId(userId) }),
  ]);
}
