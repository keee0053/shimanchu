import type { FriendRelation } from '../entities/friend';

/**
 * 友達検索で見つけた人と自分の関係を決める（どのボタンを出すかに使う）。
 * 友達になっていれば、申請が残っていても友達として扱う。
 * お互いに申請している状態は DB の関数が友達にするので起きないが、起きたときは承認できる「received」を優先する
 */
export function findFriendRelation(input: {
  userId: string;
  myUserId: string;
  friendIds: readonly string[];
  receivedFromIds: readonly string[];
  sentToIds: readonly string[];
}): FriendRelation {
  if (input.userId === input.myUserId) return 'self';
  if (input.friendIds.includes(input.userId)) return 'friend';
  if (input.receivedFromIds.includes(input.userId)) return 'received';
  if (input.sentToIds.includes(input.userId)) return 'sent';
  return 'none';
}
