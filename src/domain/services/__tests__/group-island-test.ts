import { DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import type { GroupMember } from '@/domain/entities/group';
import type { IslandType, PresenceSource } from '@/domain/entities/island';
import {
  applyMemberRemoval,
  applyPresenceUpdate,
  groupMembersByIsland,
  placeMembersOnSlots,
} from '@/domain/services/group-island';

const NOW = new Date('2026-12-07T12:00:00Z');
const HOUR_MS = 60 * 60 * 1000;

function member(
  userId: string,
  // 既定は、漂流になる1時間より新しい更新（家の島にいる人）
  presence: { islandType: IslandType; hoursAgo: number; source?: PresenceSource } | null = {
    islandType: 'home',
    hoursAgo: 0.5,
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
      source: presence.source ?? 'app',
    },
  };
}

function members(count: number): GroupMember[] {
  return Array.from({ length: count }, (_, i) => member(`user-${i}`));
}

describe('groupMembersByIsland', () => {
  it.each<{ name: string; target: GroupMember; expectedIsland: IslandType }>([
    {
      name: '家にいる人は家の島',
      target: member('a', { islandType: 'home', hoursAgo: 0.5 }),
      expectedIsland: 'home',
    },
    {
      name: '学校にいる人は学校の島',
      target: member('a', { islandType: 'school', hoursAgo: 0.5 }),
      expectedIsland: 'school',
    },
    {
      name: '外出中の人は外出中の島',
      target: member('a', { islandType: 'outside', hoursAgo: 0.5 }),
      expectedIsland: 'outside',
    },
    {
      name: '漂流中の人は海（漂流）',
      target: member('a', { islandType: 'drifting', hoursAgo: 1 }),
      expectedIsland: 'drifting',
    },
    {
      name: '1時間以上更新がない人は、保存されている島にかかわらず漂流',
      target: member('a', { islandType: 'home', hoursAgo: 1 }),
      expectedIsland: 'drifting',
    },
    {
      name: '更新が1時間より新しければ、保存されている島のまま',
      target: member('a', { islandType: 'school', hoursAgo: 0.9 }),
      expectedIsland: 'school',
    },
    {
      name: '島を見せてもらえていない人・まだ島を保存していない人は漂流',
      target: member('a', null),
      expectedIsland: 'drifting',
    },
  ])('$name', ({ target, expectedIsland }) => {
    const result = groupMembersByIsland([target], NOW);
    const islandsWithTarget = (Object.keys(result) as IslandType[]).filter((type) =>
      result[type].includes(target),
    );
    expect(islandsWithTarget).toEqual([expectedIsland]);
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

describe('applyPresenceUpdate', () => {
  const isoHoursAgo = (hoursAgo: number) =>
    new Date(NOW.getTime() - hoursAgo * HOUR_MS).toISOString();

  it.each<{
    name: string;
    initial: GroupMember[];
    update: { userId: string; islandType: IslandType; updatedAt: string; source: PresenceSource };
    expectedPresence: { islandType: IslandType; updatedAt: string; source: PresenceSource } | null;
    expectSameReference: boolean;
  }>([
    {
      name: 'グループにいないユーザーの変更は無視する',
      initial: [member('a', { islandType: 'home', hoursAgo: 2 })],
      update: { userId: 'other', islandType: 'school', updatedAt: isoHoursAgo(1), source: 'app' },
      expectedPresence: { islandType: 'home', updatedAt: isoHoursAgo(2), source: 'app' },
      expectSameReference: true,
    },
    {
      name: '更新日時が新しければ島と更新日時を更新する',
      initial: [member('a', { islandType: 'home', hoursAgo: 2 })],
      update: { userId: 'a', islandType: 'school', updatedAt: isoHoursAgo(1), source: 'app' },
      expectedPresence: { islandType: 'school', updatedAt: isoHoursAgo(1), source: 'app' },
      expectSameReference: false,
    },
    {
      name: '既存の更新日時より古ければ上書きしない',
      initial: [member('a', { islandType: 'home', hoursAgo: 1 })],
      update: { userId: 'a', islandType: 'school', updatedAt: isoHoursAgo(2), source: 'app' },
      expectedPresence: { islandType: 'home', updatedAt: isoHoursAgo(1), source: 'app' },
      expectSameReference: true,
    },
    {
      name: '既存の更新日時と同じなら上書きしない',
      initial: [member('a', { islandType: 'home', hoursAgo: 1 })],
      update: { userId: 'a', islandType: 'school', updatedAt: isoHoursAgo(1), source: 'app' },
      expectedPresence: { islandType: 'home', updatedAt: isoHoursAgo(1), source: 'app' },
      expectSameReference: true,
    },
    {
      name: '不正な更新日時なら上書きしない',
      initial: [member('a', { islandType: 'home', hoursAgo: 1 })],
      update: { userId: 'a', islandType: 'school', updatedAt: 'invalid-date', source: 'app' },
      expectedPresence: { islandType: 'home', updatedAt: isoHoursAgo(1), source: 'app' },
      expectSameReference: true,
    },
    {
      name: 'presence が null のメンバーに有効な更新が届いたら反映する',
      initial: [member('a', null)],
      update: { userId: 'a', islandType: 'outside', updatedAt: isoHoursAgo(1), source: 'app' },
      expectedPresence: { islandType: 'outside', updatedAt: isoHoursAgo(1), source: 'app' },
      expectSameReference: false,
    },
    {
      name: 'ジオフェンスからの更新なら、更新元もジオフェンスにする',
      initial: [member('a', { islandType: 'outside', hoursAgo: 2 })],
      update: { userId: 'a', islandType: 'home', updatedAt: isoHoursAgo(1), source: 'geofence' },
      expectedPresence: { islandType: 'home', updatedAt: isoHoursAgo(1), source: 'geofence' },
      expectSameReference: false,
    },
  ])('$name', ({ initial, update, expectedPresence, expectSameReference }) => {
    const result = applyPresenceUpdate(initial, update);
    expect(result === initial).toBe(expectSameReference);
    expect(result[0]?.presence).toEqual(expectedPresence);
  });
});

describe('applyMemberRemoval', () => {
  it.each<{
    name: string;
    initialIds: string[];
    removeId: string;
    expectedIds: string[];
    expectSameReference: boolean;
  }>([
    {
      name: '一覧に含まれるメンバーを削除する',
      initialIds: ['a', 'b', 'c'],
      removeId: 'b',
      expectedIds: ['a', 'c'],
      expectSameReference: false,
    },
    {
      name: '一覧に含まれないユーザーならそのまま返す',
      initialIds: ['a', 'b'],
      removeId: 'other',
      expectedIds: ['a', 'b'],
      expectSameReference: true,
    },
  ])('$name', ({ initialIds, removeId, expectedIds, expectSameReference }) => {
    const initial = initialIds.map((id) => member(id));
    const result = applyMemberRemoval(initial, removeId);
    expect(result === initial).toBe(expectSameReference);
    expect(result.map((m) => m.userId)).toEqual(expectedIds);
  });
});
