import { shouldPromptNonFriendPresence } from '@/domain/services/presence-settings';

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
