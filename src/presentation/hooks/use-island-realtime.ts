import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { groupRepository } from '@/container';
import type { GroupMember } from '@/domain/entities/group';
import { applyMemberRemoval, applyPresenceUpdate } from '@/domain/services/group-island';
import { groupKeys } from '@/presentation/queries/groups';

/**
 * 開いているグループの島に関する変更（user_presence / group_members）を Realtime で購読し、
 * TanStack Query のキャッシュへ反映するフック（#33 / #48）。
 * - 画面にフォーカスがあり、かつアプリがフォアグラウンドにある間だけ購読する
 * - バックグラウンドや別画面から戻ったときは取りこぼしを防ぐため再取得する
 */
export function useIslandRealtime(groupId: string, isFocused: boolean) {
  const queryClient = useQueryClient();
  const [isAppActive, setIsAppActive] = useState(() => AppState.currentState === 'active');
  const hadPausedRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  const shouldSubscribe = isFocused && isAppActive;

  useEffect(() => {
    if (!shouldSubscribe) {
      hadPausedRef.current = true;
      return;
    }

    if (hadPausedRef.current) {
      hadPausedRef.current = false;
      void queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    }

    const unsubscribe = groupRepository.subscribeToIsland(groupId, (event) => {
      switch (event.type) {
        case 'presence_updated':
          queryClient.setQueryData<GroupMember[]>(groupKeys.members(groupId), (members) =>
            members ? applyPresenceUpdate(members, event) : members,
          );
          break;
        case 'member_changed':
          void queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
          void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
          break;
        case 'member_removed':
          queryClient.setQueryData<GroupMember[]>(groupKeys.members(groupId), (members) =>
            members ? applyMemberRemoval(members, event.userId) : members,
          );
          void queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
          void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [groupId, queryClient, shouldSubscribe]);
}
