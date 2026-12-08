import type { AvatarConfig } from './avatar';

/** 自分に届いている、グループへの招待（承認・辞退の前） */
export type ReceivedGroupInvitation = {
  id: string;
  groupId: string;
  groupName: string;
  inviterName: string;
  invitedAt: string;
};

/** グループから送っている招待（相手が承認・辞退する前） */
export type PendingGroupInvitation = {
  id: string;
  inviteeId: string;
  /** 招待した相手の表示名。招待が pending の間はメンバーが読める。読めないときは空文字 */
  inviteeName: string;
  inviterId: string;
  invitedAt: string;
};

/** 招待を送れる相手の候補になる人 */
export type InviteePerson = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
};

/** グループの「友達の友達」の候補（group_fof_candidates） */
export type FriendOfFriendCandidate = InviteePerson & {
  /** その人と友達のメンバー（共通の友達） */
  mutualFriendIds: string[];
};

/** 招待の一覧に出す1人 */
export type InviteCandidate = InviteePerson & {
  /** 自分の友達か。友達でなければ、メンバーの誰かの友達（友達の友達） */
  isMyFriend: boolean;
  /** その人と友達のメンバー（自分を除く） */
  mutualFriendIds: string[];
  /** 送っている招待。まだ送っていなければ null */
  pendingInvitation: PendingGroupInvitation | null;
};

/** 招待の操作が、相手や招待の状態のせいでできなかったとき */
export type GroupInvitationFailure =
  /** 相手がもうグループのメンバー */
  | 'already_member'
  /** 自分の友達でも、グループの友達の友達でもない（送れない相手） */
  | 'cannot_invite'
  /** 招待がもうない（取り消された・承認や辞退が済んでいる） */
  | 'invitation_not_found'
  /** 自分がグループのメンバーではない（抜けた・外された） */
  | 'not_group_member';

export type GroupInvitationResult = { ok: true } | { ok: false; reason: GroupInvitationFailure };
