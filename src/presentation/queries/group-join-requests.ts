import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { groupJoinRequestRepository } from '@/container';

import { groupKeys } from './groups';

const joinRequestKeys = {
  mine: () => ['groupJoinRequests', 'mine'] as const,
  inviteCode: (groupId: string) => ['groupJoinRequests', groupId, 'inviteCode'] as const,
  pending: (groupId: string) => ['groupJoinRequests', groupId, 'pending'] as const,
};

/** グループの招待コード（ハイフンなし）。まだなければ作られる */
export function useGroupInviteCode(groupId: string) {
  return useQuery({
    queryKey: joinRequestKeys.inviteCode(groupId),
    queryFn: () => groupJoinRequestRepository.findInviteCode(groupId),
  });
}

/** グループの招待コードを作り直す。古いコードで届いていた申請も取り消されるので、申請の一覧も読み直す */
export function useRegenerateGroupInviteCode(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => groupJoinRequestRepository.regenerateInviteCode(groupId),
    onSuccess: (result) => {
      if (result.ok) queryClient.setQueryData(joinRequestKeys.inviteCode(groupId), result.code);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: joinRequestKeys.pending(groupId) }),
  });
}

/**
 * グループに届いている参加申請（承認・却下の前）。
 * プッシュ通知はないので、画面を開いたときに読み直す（#186）。
 * 開いたときは古いデータとして読み直される。ホームはタブで画面が残るので、ホームに来たときに読み直す
 */
export function usePendingJoinRequests(groupId: string) {
  return useQuery({
    queryKey: joinRequestKeys.pending(groupId),
    queryFn: () => groupJoinRequestRepository.findPendingForGroup(groupId),
  });
}

/** 届いた参加申請を承認する。承認した人がメンバーに入るので、メンバーとグループの一覧（人数）も読み直す */
export function useApproveJoinRequest(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => groupJoinRequestRepository.approve(requestId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: joinRequestKeys.pending(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupKeys.mine() }),
      ]),
  });
}

/** 届いた参加申請を却下する */
export function useRejectJoinRequest(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => groupJoinRequestRepository.reject(requestId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: joinRequestKeys.pending(groupId) }),
  });
}

/** 自分が送っている参加申請（承認・却下の前）。承認されたかどうかは、画面を開いたときに読み直して分かる */
export function useMyJoinRequests() {
  return useQuery({
    queryKey: joinRequestKeys.mine(),
    queryFn: () => groupJoinRequestRepository.findMine(),
  });
}

/** 招待コードで参加申請を送る。コードは groupInviteCodeSchema で整えてから渡す */
export function useRequestJoinByCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => groupJoinRequestRepository.requestByCode(code),
    onSettled: (result) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: joinRequestKeys.mine() }),
        // 「もう参加している」なら、前に読んだグループの一覧にまだないことがある（申請が承認されたあとなど）
        result?.status === 'already_member' &&
          queryClient.invalidateQueries({ queryKey: groupKeys.mine() }),
      ]),
  });
}

/**
 * 自分が送った参加申請を取り消す。
 * 取り消す前に承認されていると参加していることがあるので、グループの一覧も読み直す
 */
export function useCancelJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => groupJoinRequestRepository.cancel(requestId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: joinRequestKeys.mine() }),
        queryClient.invalidateQueries({ queryKey: groupKeys.mine() }),
      ]),
  });
}
