import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { groupRepository } from '@/container';
import type { Group, GroupMember } from '@/domain/entities/group';

export const groupKeys = {
  all: ['groups'] as const,
  mine: () => ['groups', 'mine'] as const,
  members: (groupId: string) => ['groups', groupId, 'members'] as const,
};

/** 参加しているグループの一覧（参加が新しい順） */
export function useMyGroups() {
  return useQuery<Group[]>({
    queryKey: groupKeys.mine(),
    queryFn: () => groupRepository.findMine(),
  });
}

/** グループのメンバーと、今いる島（参加が古い順） */
export function useGroupMembers(groupId: string) {
  return useQuery<GroupMember[]>({
    queryKey: groupKeys.members(groupId),
    queryFn: () => groupRepository.findMembers(groupId),
  });
}

/** グループを作成する。成功すると作成したグループの ID を返す */
export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => groupRepository.create(name),
    onSuccess: (groupId, name) => {
      // 作成したグループを一覧の先頭（参加が一番新しい）に先に入れる。
      // 読み直しを待ってから開くと、読み直しに失敗したときに古い一覧のままで、作成したグループを開けないため
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups
          ? [{ id: groupId, name, iconPath: null, memberCount: 1, memberPreviews: [] }, ...groups]
          : groups,
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}

/** グループ名を変更する（オーナーだけ） */
export function useRenameGroup(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => groupRepository.rename(groupId, name),
    onSuccess: (_, name) => {
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups?.map((group) => (group.id === groupId ? { ...group, name } : group)),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}

/**
 * 招待の候補（友達の友達）はメンバーから決まるので、メンバーが変わったら読み直す。
 * キーは queries/group-invitations.ts の invitationKeys と同じ（そちらが groups.ts を import しているので、ここでは書き下す）
 */
function invalidateGroupInvitations(queryClient: QueryClient, groupId: string) {
  void queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
}

/** メンバーをグループから削除する（オーナーだけ） */
export function useRemoveGroupMember(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => groupRepository.removeMember(groupId, userId),
    onSuccess: (_, userId) => {
      // 削除した人を先に一覧から除く（島からもすぐに消える。#49）
      queryClient.setQueryData<GroupMember[]>(groupKeys.members(groupId), (members) =>
        members?.filter((member) => member.userId !== userId),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
      // メンバーの人数も先に減らす（読み直しに失敗しても、削除した結果を出せるように）
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups?.map((group) =>
          group.id === groupId
            ? {
                ...group,
                memberCount: group.memberCount - 1,
                memberPreviews: group.memberPreviews.filter((member) => member.userId !== userId),
              }
            : group,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
      invalidateGroupInvitations(queryClient, groupId);
    },
  });
}

/** オーナーをほかのメンバーに譲る（オーナーだけ） */
export function useTransferGroupOwnership(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newOwnerId: string) => groupRepository.transferOwnership(groupId, newOwnerId),
    // 失敗しても、ほかの人がオーナーになっていることがあるので、読み直して今の役割を出す
    onSettled: () => queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) }),
  });
}

/** グループから退出する */
export function useLeaveGroup(groupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => groupRepository.leave(groupId),
    onSuccess: () => {
      // 抜けたグループを先に一覧から除く。ホームは残りのグループから開き直す（selectGroupToOpen）
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups?.filter((group) => group.id !== groupId),
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}
