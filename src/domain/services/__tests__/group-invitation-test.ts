import { DEFAULT_AVATAR_CONFIG } from '@/domain/entities/avatar';
import type {
  FriendOfFriendCandidate,
  InviteePerson,
  PendingGroupInvitation,
} from '@/domain/entities/group-invitation';
import { buildInviteCandidates } from '@/domain/services/group-invitation';

const ME = 'me';

function person(userId: string, displayName = userId): InviteePerson {
  return { userId, displayName, avatarConfig: DEFAULT_AVATAR_CONFIG };
}

function fof(
  userId: string,
  mutualFriendIds: string[],
  displayName = userId,
): FriendOfFriendCandidate {
  return { ...person(userId, displayName), mutualFriendIds };
}

function invitation(inviteeId: string): PendingGroupInvitation {
  return {
    id: `inv-${inviteeId}`,
    inviteeId,
    inviteeName: inviteeId,
    inviterId: ME,
    invitedAt: '2026-12-08T00:00:00Z',
  };
}

type Input = Parameters<typeof buildInviteCandidates>[0];

const EMPTY: Input = {
  myUserId: ME,
  myFriends: [],
  friendOfFriendCandidates: [],
  memberIds: [ME],
  pendingInvitations: [],
};

describe('buildInviteCandidates', () => {
  it.each<{ name: string; input: Partial<Input>; expectedIds: string[] }>([
    {
      name: '自分の友達と、友達の友達の候補の両方を出す',
      input: { myFriends: [person('a')], friendOfFriendCandidates: [fof('b', ['m1'])] },
      expectedIds: ['a', 'b'],
    },
    {
      name: 'すでにメンバーの人は出さない',
      input: {
        myFriends: [person('a'), person('m1')],
        friendOfFriendCandidates: [fof('m2', ['m1'])],
        memberIds: [ME, 'm1', 'm2'],
      },
      expectedIds: ['a'],
    },
    {
      name: '自分の友達で、友達の友達の候補にも入っている人は1回だけ出す',
      input: { myFriends: [person('a')], friendOfFriendCandidates: [fof('a', [ME, 'm1'])] },
      expectedIds: ['a'],
    },
    {
      name: '自分の友達を先に名前順、友達の友達は共通の友達が多い順に並べる',
      input: {
        myFriends: [person('f2', 'まき'), person('f1', 'あい')],
        friendOfFriendCandidates: [fof('c1', ['m1']), fof('c2', ['m1', 'm2'])],
        memberIds: [ME, 'm1', 'm2'],
      },
      expectedIds: ['f1', 'f2', 'c2', 'c1'],
    },
    {
      name: '友達の友達は、共通の友達の数が同じなら名前順に並べる',
      input: {
        friendOfFriendCandidates: [fof('c1', ['m1'], 'さとう'), fof('c2', ['m1'], 'いとう')],
        memberIds: [ME, 'm1'],
      },
      expectedIds: ['c2', 'c1'],
    },
  ])('$name', ({ input, expectedIds }) => {
    const result = buildInviteCandidates({ ...EMPTY, ...input });
    expect(result.map((c) => c.userId)).toEqual(expectedIds);
  });

  it.each<{
    name: string;
    input: Partial<Input>;
    userId: string;
    expected: { isMyFriend: boolean; mutualFriendIds: string[]; invited: boolean };
  }>([
    {
      name: '自分の友達は isMyFriend になり、共通の友達から自分を除く',
      input: { myFriends: [person('a')], friendOfFriendCandidates: [fof('a', [ME, 'm1'])] },
      userId: 'a',
      expected: { isMyFriend: true, mutualFriendIds: ['m1'], invited: false },
    },
    {
      name: '友達の友達は isMyFriend にならず、共通の友達をそのまま出す',
      input: { friendOfFriendCandidates: [fof('b', ['m1', 'm2'])] },
      userId: 'b',
      expected: { isMyFriend: false, mutualFriendIds: ['m1', 'm2'], invited: false },
    },
    {
      name: '友達の友達の候補に入っていない自分の友達は、共通の友達なし',
      input: { myFriends: [person('a')] },
      userId: 'a',
      expected: { isMyFriend: true, mutualFriendIds: [], invited: false },
    },
    {
      name: '送っている招待があれば招待済み',
      input: { myFriends: [person('a')], pendingInvitations: [invitation('a')] },
      userId: 'a',
      expected: { isMyFriend: true, mutualFriendIds: [], invited: true },
    },
  ])('$name', ({ input, userId, expected }) => {
    const candidate = buildInviteCandidates({ ...EMPTY, ...input }).find(
      (c) => c.userId === userId,
    );
    expect({
      isMyFriend: candidate?.isMyFriend,
      mutualFriendIds: candidate?.mutualFriendIds,
      invited: candidate?.pendingInvitation != null,
    }).toEqual(expected);
  });
});
