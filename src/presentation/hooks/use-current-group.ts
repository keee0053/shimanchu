import { selectGroupToOpen } from '@/domain/services/group';
import { useMyGroups } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';
import {
  useLastOpenedGroupReadyStore,
  useLastOpenedGroupStore,
} from '@/presentation/stores/last-opened-group-store';

/**
 * ホームで開いているグループ。どのグループを開くかは domain の selectGroupToOpen で決める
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
    groups.data && hydrated ? selectGroupToOpen(groups.data, lastOpenedGroupId) : undefined;

  return {
    groups,
    /** 開いているグループ。参加しているグループがなければ null、読み込み中は undefined */
    group,
    /** 最後に開いたグループを端末から読み込み終わったか。終わるまでは openGroup で開いたグループを保存できない */
    ready: hydrated,
    openGroup: (groupId: string) => {
      // 最後に開いたグループを端末から読み込み終わるまでは保存しない（あとから読み込んだ値で上書きされるため）
      if (userId && hydrated) setLastOpenedGroup(userId, groupId);
    },
  };
}
