import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

/** グループを作成する。成功すると作成したグループの ID を返す */
export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => groupRepository.create(name),
    // 一覧を読み直し終わるまで作成中のままにする（読み直す前にホームへ戻ると、作成したグループがまだ一覧にない）
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKeys.mine() }),
  });
}
