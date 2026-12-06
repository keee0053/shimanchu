import type { Group } from '../entities/group';

/**
 * ホームで開くグループを決める。最後に開いたグループが参加しているグループの中にあればそれを、
 * なければ（まだ開いたことがない・抜けた）参加が一番新しいグループを開く。参加しているグループがなければ null
 *
 * @param groups 参加しているグループ（参加が新しい順）
 */
export function selectGroupToOpen(
  groups: Group[],
  lastOpenedGroupId: string | undefined,
): Group | null {
  return groups.find((group) => group.id === lastOpenedGroupId) ?? groups[0] ?? null;
}
