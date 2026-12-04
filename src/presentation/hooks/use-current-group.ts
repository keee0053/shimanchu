import { useMyGroups } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';
import {
  useLastOpenedGroupReadyStore,
  useLastOpenedGroupStore,
} from '@/presentation/stores/last-opened-group-store';

/**
 * ホームで開いているグループ。最後に開いたグループを使い、
 * まだ開いたことがない・抜けたなどで一覧にないときは、参加が一番新しいグループにする
 */
export function useCurrentGroup() {
  const userId = useAuthStore((s) => s.userId);
  const groups = useMyGroups();
  const hydrated = useLastOpenedGroupReadyStore((s) => s.ready);
  const lastOpenedGroupId = useLastOpenedGroupStore((s) =>
    userId ? s.groupIdByUser[userId] : undefined,
  );
  const setLastOpenedGroup = useLastOpenedGroupStore((s) => s.setLastOpenedGroup);

  const group =
    groups.data && hydrated
      ? (groups.data.find((g) => g.id === lastOpenedGroupId) ?? groups.data[0] ?? null)
      : undefined;

  return {
    groups,
    /** 開いているグループ。参加しているグループがなければ null、読み込み中は undefined */
    group,
    openGroup: (groupId: string) => {
      if (userId) setLastOpenedGroup(userId, groupId);
    },
  };
}
