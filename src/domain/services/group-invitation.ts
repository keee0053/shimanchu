import type {
  FriendOfFriendCandidate,
  InviteCandidate,
  InviteePerson,
  PendingGroupInvitation,
} from '../entities/group-invitation';

/**
 * グループに招待できる人の一覧を作る（#27）。
 * - 招待を送れるのは、自分の友達と、グループの「友達の友達」の候補（メンバーの誰かの友達で discoverable な人）
 *   友達の友達の候補には、discoverable をオフにしている自分の友達は入らないので、自分の友達は別に足す
 * - すでにメンバーの人は出さない
 * - 自分の友達を先に、名前順で並べる。友達の友達は、共通の友達が多い順・名前順で並べる
 * - 送っている招待があれば付ける（招待済みの表示と、取り消しに使う）
 */
export function buildInviteCandidates(input: {
  myUserId: string;
  myFriends: InviteePerson[];
  friendOfFriendCandidates: FriendOfFriendCandidate[];
  memberIds: string[];
  pendingInvitations: PendingGroupInvitation[];
}): InviteCandidate[] {
  const members = new Set(input.memberIds);
  const myFriendIds = new Set(input.myFriends.map((friend) => friend.userId));
  const mutualByUser = new Map(
    input.friendOfFriendCandidates.map((candidate) => [
      candidate.userId,
      // 自分は共通の友達として出さない（自分の友達かどうかは isMyFriend で分かる）
      candidate.mutualFriendIds.filter((id) => id !== input.myUserId),
    ]),
  );
  const invitationByUser = new Map(
    input.pendingInvitations.map((invitation) => [invitation.inviteeId, invitation]),
  );

  const toCandidate = (person: InviteePerson, isMyFriend: boolean): InviteCandidate => ({
    userId: person.userId,
    displayName: person.displayName,
    avatarConfig: person.avatarConfig,
    isMyFriend,
    mutualFriendIds: mutualByUser.get(person.userId) ?? [],
    pendingInvitation: invitationByUser.get(person.userId) ?? null,
  });

  const friends = input.myFriends
    .filter((friend) => !members.has(friend.userId) && friend.userId !== input.myUserId)
    .map((friend) => toCandidate(friend, true))
    .sort(byName);

  const friendsOfFriends = input.friendOfFriendCandidates
    .filter(
      (candidate) =>
        !members.has(candidate.userId) &&
        !myFriendIds.has(candidate.userId) &&
        candidate.userId !== input.myUserId,
    )
    .map((candidate) => toCandidate(candidate, false))
    .sort((a, b) => b.mutualFriendIds.length - a.mutualFriendIds.length || byName(a, b));

  return [...friends, ...friendsOfFriends];
}

function byName(a: InviteePerson, b: InviteePerson) {
  return a.displayName.localeCompare(b.displayName, 'ja') || a.userId.localeCompare(b.userId);
}
