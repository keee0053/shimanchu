import { useQuery } from '@tanstack/react-query';

import { groupRepository } from '@/container';
import type { Group } from '@/domain/entities/group';

const groupKeys = {
  all: ['groups'] as const,
  mine: () => ['groups', 'mine'] as const,
};

/** 参加しているグループの一覧（参加が新しい順） */
export function useMyGroups() {
  return useQuery<Group[]>({
    queryKey: groupKeys.mine(),
    queryFn: () => groupRepository.findMine(),
  });
}
