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
  const shouldRefetchOnSubscribedRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  const shouldSubscribe = isFocused && isAppActive;

  useEffect(() => {
    if (!shouldSubscribe) {
      shouldRefetchOnSubscribedRef.current = true;
      return;
    }

    let active = true;
    let hasSubscribedInSession = false;

    const invalidateGroupQueries = () => {
      void queryClient.invalidateQueries({ queryKey: groupKeys.members(groupId) });
      void queryClient.invalidateQueries({ queryKey: groupKeys.mine() });
    };

    const updateMembersSafely = async (
      updater: (members: GroupMember[]) => GroupMember[],
      shouldInvalidateAfter = false,
    ) => {
      // 進行中のメンバー取得が Realtime で反映した新しい値を古い結果で上書きしないよう先にキャンセルする
      await queryClient.cancelQueries({ queryKey: groupKeys.members(groupId), exact: true });
      if (!active) return;
      queryClient.setQueryData<GroupMember[]>(groupKeys.members(groupId), (members) =>
        members ? updater(members) : members,
      );
      if (shouldInvalidateAfter) {
        invalidateGroupQueries();
      }
    };

    const unsubscribe = groupRepository.subscribeToIsland(groupId, (event) => {
      switch (event.type) {
        case 'subscribed':
          // チャンネル接続完了後（再接続・復帰時）に再取得し、接続完了前の変更取りこぼしを防ぐ
          if (shouldRefetchOnSubscribedRef.current || hasSubscribedInSession) {
            shouldRefetchOnSubscribedRef.current = false;
            invalidateGroupQueries();
          }
          hasSubscribedInSession = true;
          break;
        case 'presence_updated':
          void updateMembersSafely((members) => applyPresenceUpdate(members, event));
          break;
        case 'member_changed':
          invalidateGroupQueries();
          break;
        case 'member_removed':
          void updateMembersSafely((members) => applyMemberRemoval(members, event.userId), true);
          break;
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [groupId, queryClient, shouldSubscribe]);
}
