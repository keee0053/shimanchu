import type { FriendRelation } from '@/domain/entities/friend';
import { findFriendRelation } from '@/domain/services/friend';

describe('findFriendRelation', () => {
  it.each<{
    name: string;
    userId: string;
    friendIds: string[];
    receivedFromIds: string[];
    sentToIds: string[];
    expected: FriendRelation;
  }>([
    {
      name: '自分を見つけたら self',
      userId: 'me',
      friendIds: [],
      receivedFromIds: [],
      sentToIds: [],
      expected: 'self',
    },
    {
      name: '友達なら friend',
      userId: 'a',
      friendIds: ['a'],
      receivedFromIds: [],
      sentToIds: [],
      expected: 'friend',
    },
    {
      name: '友達なら、申請が残っていても friend',
      userId: 'a',
      friendIds: ['a'],
      receivedFromIds: ['a'],
      sentToIds: ['a'],
      expected: 'friend',
    },
    {
      name: '相手から申請が届いていれば received',
      userId: 'a',
      friendIds: ['b'],
      receivedFromIds: ['a'],
      sentToIds: [],
      expected: 'received',
    },
    {
      name: 'お互いに申請していたら、承認できる received',
      userId: 'a',
      friendIds: [],
      receivedFromIds: ['a'],
      sentToIds: ['a'],
      expected: 'received',
    },
    {
      name: '自分が申請していれば sent',
      userId: 'a',
      friendIds: [],
      receivedFromIds: ['b'],
      sentToIds: ['a'],
      expected: 'sent',
    },
    {
      name: '何もなければ none',
      userId: 'a',
      friendIds: ['b'],
      receivedFromIds: ['c'],
      sentToIds: ['d'],
      expected: 'none',
    },
  ])('$name', ({ userId, friendIds, receivedFromIds, sentToIds, expected }) => {
    expect(
      findFriendRelation({ userId, myUserId: 'me', friendIds, receivedFromIds, sentToIds }),
    ).toBe(expected);
  });
});
