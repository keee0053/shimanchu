import type { GroupMember } from '../entities/group';
import { ISLAND_TYPES, type IslandType } from '../entities/island';
import { resolveDisplayedIsland } from './island';

/**
 * メンバーを、画面に出す島ごとに分ける。
 * - 島は保存されている島と最終更新日時から決める（24時間以上更新がなければ漂流）
 * - 島を見せてもらえていない人（presence が null）は、どの島にも入れない（#63）
 */
export function groupMembersByIsland(
  members: GroupMember[],
  now: Date = new Date(),
): Record<IslandType, GroupMember[]> {
  const result = Object.fromEntries(ISLAND_TYPES.map((type) => [type, []])) as unknown as Record<
    IslandType,
    GroupMember[]
  >;
  for (const member of members) {
    if (!member.presence) continue;
    const island = resolveDisplayedIsland(
      member.presence.islandType,
      member.presence.updatedAt,
      now,
    );
    result[island].push(member);
  }
  return result;
}

/** 島の中でメンバーを置く位置（0 から slotCount - 1 の番号） */
export type PlacedMember = {
  member: GroupMember;
  slot: number;
};

/**
 * 1つの島のメンバーを、島の中の位置（slot）に重ならないように置く（#29）。
 * - 位置はユーザー ID から決め、開くたびや並び順が変わっても同じ人は同じ位置に置く。
 *   ほかの人と同じ位置になったときだけ、次の空いている位置にずらす
 * - 入りきらない人は overflow に入れる（画面では「+N」を出し、押すと一覧を出す）
 * - 自分（myUserId）は、入りきらないときも必ず置く
 */
export function placeMembersOnSlots(
  members: GroupMember[],
  myUserId: string | null,
  slotCount: number,
): { placed: PlacedMember[]; overflow: GroupMember[] } {
  // 自分を先に、ほかの人はユーザー ID から決まる順に並べる（入力の並び順に左右されないように）
  const ordered = [...members].sort((a, b) => {
    if (a.userId === myUserId) return -1;
    if (b.userId === myUserId) return 1;
    return hashUserId(a.userId) - hashUserId(b.userId) || a.userId.localeCompare(b.userId);
  });

  const capacity = Math.max(0, slotCount);
  const visible = ordered.slice(0, capacity);
  const overflow = ordered.slice(capacity);

  const taken = new Set<number>();
  const placed = visible.map((member) => {
    let slot = hashUserId(member.userId) % capacity;
    while (taken.has(slot)) {
      slot = (slot + 1) % capacity;
    }
    taken.add(slot);
    return { member, slot };
  });

  return { placed, overflow };
}

/** ユーザー ID から 0 以上の整数を決める（FNV-1a）。同じ ID からは必ず同じ値になる */
function hashUserId(userId: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
