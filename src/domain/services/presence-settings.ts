/**
 * 友達ではないメンバーへの公開設定が未設定（null）のまま、友達ではないメンバーがいるグループに入ったか。
 * true のとき、初めて見せるか見せないかを選ぶ確認画面を出す（#31 #67 #130）
 */
export function shouldPromptNonFriendPresence(input: {
  myUserId: string;
  shareWithNonFriends: boolean | null;
  groupMemberIds: string[];
  friendIds: string[];
}): boolean {
  if (input.shareWithNonFriends !== null) {
    return false;
  }
  const excludedIds = new Set([input.myUserId, ...input.friendIds]);
  return input.groupMemberIds.some((id) => !excludedIds.has(id));
}
