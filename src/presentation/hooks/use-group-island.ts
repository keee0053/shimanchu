import { useMemo } from 'react';

import { groupMembersByIsland } from '@/domain/services/group-island';
import { useGroupMembers } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

/**
 * グループの島に出すメンバー。どの島に置くかは domain の groupMembersByIsland で決める。
 * 自分の島は、サーバーに保存した値より新しい端末の判定があればそちらを使う（移動したらすぐ自分のアバターが動くように）
 */
export function useGroupIsland(groupId: string) {
  const myUserId = useAuthStore((s) => s.userId) ?? null;
  const members = useGroupMembers(groupId);
  const latestEvaluation = usePresenceEvaluationStore((s) => s.latestEvaluation);

  const membersByIsland = useMemo(() => {
    if (!members.data) return undefined;
    const withMyLatest = members.data.map((member) =>
      member.userId === myUserId &&
      latestEvaluation &&
      // ほかの端末であとから保存した島のほうが新しいときは、サーバーの値を使う
      (!member.presence || isLater(latestEvaluation.updatedAt, member.presence.updatedAt))
        ? {
            ...member,
            presence: {
              islandType: latestEvaluation.islandType,
              updatedAt: latestEvaluation.updatedAt,
            },
          }
        : member,
    );
    return groupMembersByIsland(withMyLatest);
  }, [members.data, myUserId, latestEvaluation]);

  return {
    members,
    myUserId,
    /** 島ごとのメンバー。読み込み中・読み込めなかったときは undefined */
    membersByIsland,
  };
}

function isLater(a: string, b: string) {
  return new Date(a).getTime() > new Date(b).getTime();
}
