import { useQuery } from '@tanstack/react-query';

import { groupRepository } from '@/container';
import type { Group, GroupMember } from '@/domain/entities/group';

const groupKeys = {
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
