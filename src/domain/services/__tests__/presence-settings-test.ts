import { DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import type {
  GroupMemberIdentity,
  NonFriendPresenceMember,
} from '@/domain/entities/presence-settings';
import {
  buildNonFriendPresenceMembers,
  resolveNonFriendVisibility,
  shouldPromptNonFriendPresence,
} from '@/domain/services/presence-settings';

function person(userId: string, displayName: string): GroupMemberIdentity {
  return {
    userId,
    displayName,
    avatarConfig: DEFAULT_AVATAR_CONFIG,
  };
}

describe('buildNonFriendPresenceMembers', () => {
  it.each<{
    name: string;
    groupMembers: GroupMemberIdentity[];
    friendIds: string[];
    overrides: Record<string, boolean | null>;
    expected: NonFriendPresenceMember[];
  }>([
    {
      name: '自分と友達を除き、複数グループの重複をまとめて名前順に並べる',
      groupMembers: [
        person('me', '自分'),
        person('friend-1', 'ともだち'),
        person('nf-b', 'ぶた'),
        person('nf-a', 'あひる'),
        person('nf-b', 'ぶた'),
      ],
      friendIds: ['friend-1'],
      overrides: { 'nf-a': true, 'nf-b': false },
      expected: [
        { ...person('nf-a', 'あひる'), overrideVisible: true },
        { ...person('nf-b', 'ぶた'), overrideVisible: false },
      ],
    },
    {
      name: '上書きが未登録または null の人は null になる',
      groupMembers: [person('nf-1', 'たろう'), person('nf-2', 'はなこ')],
      friendIds: [],
      overrides: { 'nf-2': null },
      expected: [
        { ...person('nf-1', 'たろう'), overrideVisible: null },
        { ...person('nf-2', 'はなこ'), overrideVisible: null },
      ],
    },
    {
      name: '友達ではないメンバーがいなければ空配列',
      groupMembers: [person('me', '自分'), person('friend-1', 'ともだち')],
      friendIds: ['friend-1'],
      overrides: {},
      expected: [],
    },
  ])('$name', ({ groupMembers, friendIds, overrides, expected }) => {
    expect(
      buildNonFriendPresenceMembers({
        myUserId: 'me',
        groupMembers,
        friendIds,
        overrides,
      }),
    ).toEqual(expected);
  });
});

describe('resolveNonFriendVisibility', () => {
  it.each<{
    name: string;
    shareWithNonFriends: boolean | null;
    overrideVisible: boolean | null;
    expected: boolean;
  }>([
    {
      name: '全体 null / 上書き null -> 見せない',
      shareWithNonFriends: null,
      overrideVisible: null,
      expected: false,
    },
    {
      name: '全体 false / 上書き null -> 見せない',
      shareWithNonFriends: false,
      overrideVisible: null,
      expected: false,
    },
    {
      name: '全体 true / 上書き null -> 見せる',
      shareWithNonFriends: true,
      overrideVisible: null,
      expected: true,
    },
    {
      name: '全体 null / 上書き true -> 見せる',
      shareWithNonFriends: null,
      overrideVisible: true,
      expected: true,
    },
    {
      name: '全体 false / 上書き true -> 見せる',
      shareWithNonFriends: false,
      overrideVisible: true,
      expected: true,
    },
    {
      name: '全体 true / 上書き false -> 見せない',
      shareWithNonFriends: true,
      overrideVisible: false,
      expected: false,
    },
    {
      name: '全体 null / 上書き false -> 見せない',
      shareWithNonFriends: null,
      overrideVisible: false,
      expected: false,
    },
  ])('$name', ({ shareWithNonFriends, overrideVisible, expected }) => {
    expect(resolveNonFriendVisibility(shareWithNonFriends, overrideVisible)).toBe(expected);
  });
});

describe('shouldPromptNonFriendPresence', () => {
  it.each<{
    name: string;
    shareWithNonFriends: boolean | null;
    groupMemberIds: string[];
    friendIds: string[];
    expected: boolean;
  }>([
    {
      name: '全体設定が未設定で、友達ではないメンバーがいれば true',
      shareWithNonFriends: null,
      groupMemberIds: ['me', 'friend-1', 'other-1'],
      friendIds: ['friend-1'],
      expected: true,
    },
    {
      name: '全体設定が未設定でも、自分と友達だけなら false',
      shareWithNonFriends: null,
      groupMemberIds: ['me', 'friend-1'],
      friendIds: ['friend-1'],
      expected: false,
    },
    {
      name: '全体設定が見せる（true）になっていれば false',
      shareWithNonFriends: true,
      groupMemberIds: ['me', 'other-1'],
      friendIds: [],
      expected: false,
    },
    {
      name: '全体設定が見せない（false）になっていれば false',
      shareWithNonFriends: false,
      groupMemberIds: ['me', 'other-1'],
      friendIds: [],
      expected: false,
    },
  ])('$name', ({ shareWithNonFriends, groupMemberIds, friendIds, expected }) => {
    expect(
      shouldPromptNonFriendPresence({
        myUserId: 'me',
        shareWithNonFriends,
        groupMemberIds,
        friendIds,
      }),
    ).toBe(expected);
  });
});
