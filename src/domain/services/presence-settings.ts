import type { GroupMemberIdentity, NonFriendPresenceMember } from '../entities/presence-settings';

/**
 * 参加しているグループのメンバー一覧から、自分と友達を除いて重複をまとめ、
 * 「友達ではないメンバー」と個別上書きの設定を組み立てる（#31 #67）
 */
export function buildNonFriendPresenceMembers(input: {
  myUserId: string;
  groupMembers: GroupMemberIdentity[];
  friendIds: string[];
  overrides: Record<string, boolean | null>;
}): NonFriendPresenceMember[] {
  const excludedIds = new Set([input.myUserId, ...input.friendIds]);
  const seen = new Set<string>();
  const members: NonFriendPresenceMember[] = [];

  for (const member of input.groupMembers) {
    if (excludedIds.has(member.userId) || seen.has(member.userId)) {
      continue;
    }
    seen.add(member.userId);
    members.push({
      userId: member.userId,
      displayName: member.displayName,
      avatarConfig: member.avatarConfig,
      overrideVisible: input.overrides[member.userId] ?? null,
    });
  }

  return members.sort(
    (a, b) => a.displayName.localeCompare(b.displayName, 'ja') || a.userId.localeCompare(b.userId),
  );
}

/**
 * 友達ではないメンバー1人に対して、今実際に島が見えているか（上書き → 全体設定の順で判定する）
 */
export function resolveNonFriendVisibility(
  shareWithNonFriends: boolean | null,
  overrideVisible: boolean | null,
): boolean {
  if (overrideVisible !== null) {
    return overrideVisible;
  }
  return shareWithNonFriends === true;
}

/**
 * 全体の設定が未設定（null）のまま、友達ではないメンバーがいるグループに入ったか。
 * true のとき、初めて見せるか見せないかを選ぶ確認画面を出す（#31 #67）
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
