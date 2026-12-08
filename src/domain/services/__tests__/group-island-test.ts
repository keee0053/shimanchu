import { DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import type { GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { groupMembersByIsland, placeMembersOnSlots } from '@/domain/services/group-island';

const NOW = new Date('2026-12-07T12:00:00Z');
const HOUR_MS = 60 * 60 * 1000;

function member(
  userId: string,
  presence: { islandType: IslandType; hoursAgo: number } | null = {
    islandType: 'home',
    hoursAgo: 1,
  },
): GroupMember {
  return {
    userId,
    displayName: userId,
    avatarConfig: DEFAULT_AVATAR_CONFIG,
    role: 'member',
    presence: presence && {
      islandType: presence.islandType,
      updatedAt: new Date(NOW.getTime() - presence.hoursAgo * HOUR_MS).toISOString(),
    },
  };
}

function members(count: number): GroupMember[] {
  return Array.from({ length: count }, (_, i) => member(`user-${i}`));
}

describe('groupMembersByIsland', () => {
  it.each<{ name: string; target: GroupMember; expectedIsland: IslandType | null }>([
    {
      name: '家にいる人は家の島',
      target: member('a', { islandType: 'home', hoursAgo: 1 }),
      expectedIsland: 'home',
    },
    {
      name: '学校にいる人は学校の島',
      target: member('a', { islandType: 'school', hoursAgo: 1 }),
      expectedIsland: 'school',
    },
    {
      name: '外出中の人は外出中の島',
      target: member('a', { islandType: 'outside', hoursAgo: 1 }),
      expectedIsland: 'outside',
    },
    {
      name: '漂流中の人は海（漂流）',
      target: member('a', { islandType: 'drifting', hoursAgo: 1 }),
      expectedIsland: 'drifting',
    },
    {
      name: '24時間以上更新がない人は、保存されている島にかかわらず漂流',
      target: member('a', { islandType: 'home', hoursAgo: 24 }),
      expectedIsland: 'drifting',
    },
    {
      name: '更新が24時間より新しければ、保存されている島のまま',
      target: member('a', { islandType: 'school', hoursAgo: 23.9 }),
      expectedIsland: 'school',
    },
    {
      name: '島を見せてもらえていない人は、どの島にも入れない',
      target: member('a', null),
      expectedIsland: null,
    },
  ])('$name', ({ target, expectedIsland }) => {
    const result = groupMembersByIsland([target], NOW);
    const islandsWithTarget = (Object.keys(result) as IslandType[]).filter((type) =>
      result[type].includes(target),
    );
    expect(islandsWithTarget).toEqual(expectedIsland ? [expectedIsland] : []);
  });
});

describe('placeMembersOnSlots', () => {
  it.each<{
    name: string;
    memberCount: number;
    slotCount: number;
    expectedPlaced: number;
    expectedOverflow: number;
  }>([
    {
      name: '位置より人数が少なければ全員置く',
      memberCount: 3,
      slotCount: 6,
      expectedPlaced: 3,
      expectedOverflow: 0,
    },
    {
      name: '位置と人数が同じなら全員置く',
      memberCount: 6,
      slotCount: 6,
      expectedPlaced: 6,
      expectedOverflow: 0,
    },
    {
      name: '入りきらない人は overflow に入れる',
      memberCount: 9,
      slotCount: 6,
      expectedPlaced: 6,
      expectedOverflow: 3,
    },
    {
      name: '位置がないときは全員 overflow',
      memberCount: 2,
      slotCount: 0,
      expectedPlaced: 0,
      expectedOverflow: 2,
    },
  ])('$name', ({ memberCount, slotCount, expectedPlaced, expectedOverflow }) => {
    const { placed, overflow } = placeMembersOnSlots(members(memberCount), null, slotCount);

    expect(placed).toHaveLength(expectedPlaced);
    expect(overflow).toHaveLength(expectedOverflow);
    // 同じ位置に2人置かない・範囲の外に置かない
    const slots = placed.map((p) => p.slot);
    expect(new Set(slots).size).toBe(slots.length);
    expect(slots.every((slot) => slot >= 0 && slot < slotCount)).toBe(true);
  });

  it.each<{ name: string; memberCount: number; slotCount: number }>([
    { name: '入りきるとき', memberCount: 3, slotCount: 6 },
    { name: '入りきらないとき', memberCount: 10, slotCount: 4 },
  ])('自分は必ず置く（$name）', ({ memberCount, slotCount }) => {
    const all = members(memberCount);
    const me = all[all.length - 1];

    const { placed, overflow } = placeMembersOnSlots(all, me.userId, slotCount);

    expect(placed.map((p) => p.member)).toContain(me);
    expect(overflow).not.toContain(me);
  });

  it.each<{ name: string; reorder: (list: GroupMember[]) => GroupMember[] }>([
    { name: '同じ並び順', reorder: (list) => [...list] },
    { name: '逆の並び順', reorder: (list) => [...list].reverse() },
  ])('同じメンバーなら、並び順にかかわらず同じ人を同じ位置に置く（$name）', ({ reorder }) => {
    const all = members(5);
    const toSlots = (list: GroupMember[]) =>
      Object.fromEntries(
        placeMembersOnSlots(list, 'user-0', 8).placed.map((p) => [p.member.userId, p.slot]),
      );

    expect(toSlots(reorder(all))).toEqual(toSlots(all));
  });
});
