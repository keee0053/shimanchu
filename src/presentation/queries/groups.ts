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
    onSuccess: (groupId, name) => {
      // 作成したグループを一覧の先頭（参加が一番新しい）に先に入れる。
      // 読み直しを待ってから開くと、読み直しに失敗したときに古い一覧のままで、作成したグループを開けないため
      queryClient.setQueryData<Group[]>(groupKeys.mine(), (groups) =>
        groups ? [{ id: groupId, name, memberCount: 1 }, ...groups] : groups,
      );
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    },
  });
}
