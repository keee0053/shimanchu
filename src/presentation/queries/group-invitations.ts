import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { friendRepository, groupInvitationRepository } from '@/container';

import { groupKeys } from './groups';

const invitationKeys = {
  received: () => ['groupInvitations', 'received'] as const,
  pending: (groupId: string) => ['groupInvitations', groupId, 'pending'] as const,
  friendOfFriends: (groupId: string) => ['groupInvitations', groupId, 'friendOfFriends'] as const,
  dismissed: (groupId: string) => ['groupInvitations', groupId, 'dismissed'] as const,
};

const friendKeys = {
  mine: () => ['friends', 'mine'] as const,
};

/** 自分に届いている招待（新しい順） */
export function useReceivedInvitations() {
  return useQuery({
    queryKey: invitationKeys.received(),
    queryFn: () => groupInvitationRepository.findReceived(),
  });
}

/** 自分の友達 */
export function useMyFriends() {
  return useQuery({
    queryKey: friendKeys.mine(),
    queryFn: () => friendRepository.findMine(),
  });
}

/** グループから送っている招待 */
export function usePendingInvitations(groupId: string) {
  return useQuery({
    queryKey: invitationKeys.pending(groupId),
    queryFn: () => groupInvitationRepository.findPending(groupId),
  });
}

/** グループの「友達の友達」の候補（非表示にした人を除く） */
export function useFriendOfFriendCandidates(groupId: string) {
  return useQuery({
    queryKey: invitationKeys.friendOfFriends(groupId),
    queryFn: () => groupInvitationRepository.findFriendOfFriendCandidates(groupId),
  });
}

/** グループで非表示にした「友達の友達」の候補 */
export function useDismissedCandidates(groupId: string) {
  return useQuery({
    queryKey: invitationKeys.dismissed(groupId),
    queryFn: () => groupInvitationRepository.findDismissedCandidates(groupId),
  });
}

/** 招待を送る。成功しても失敗しても、送っている招待と候補を読み直す（ほかのメンバーの操作で変わっていることがある） */
export function useSendInvitation(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteeId: string) => groupInvitationRepository.send(groupId, inviteeId),
    onSettled: () => invalidateGroupInvitations(queryClient, groupId),
  });
}

/** 自分が送った招待を取り消す */
export function useCancelInvitation(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => groupInvitationRepository.cancel(invitationId),
    onSettled: () => invalidateGroupInvitations(queryClient, groupId),
  });
}

/** 「友達の友達」の候補を非表示にする */
export function useDismissCandidate(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => groupInvitationRepository.dismissCandidate(groupId, userId),
    onSettled: () => invalidateGroupInvitations(queryClient, groupId),
  });
}

/** 候補の非表示を取り消す */
export function useRestoreCandidate(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => groupInvitationRepository.restoreCandidate(groupId, userId),
    onSettled: () => invalidateGroupInvitations(queryClient, groupId),
  });
}

/**
 * 届いた招待を承認して、グループに参加する。
 * 参加したグループがホームの一覧に入るよう、グループの一覧を読み直し終わるまで承認中のままにする
 */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => groupInvitationRepository.accept(invitationId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: invitationKeys.received() }),
        queryClient.invalidateQueries({ queryKey: groupKeys.mine() }),
      ]),
  });
}

/** 届いた招待を辞退する */
export function useDeclineInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => groupInvitationRepository.decline(invitationId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: invitationKeys.received() }),
  });
}

function invalidateGroupInvitations(
  queryClient: ReturnType<typeof useQueryClient>,
  groupId: string,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: invitationKeys.pending(groupId) }),
    queryClient.invalidateQueries({ queryKey: invitationKeys.friendOfFriends(groupId) }),
    queryClient.invalidateQueries({ queryKey: invitationKeys.dismissed(groupId) }),
  ]);
}
