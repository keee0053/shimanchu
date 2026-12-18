import type { AvatarConfig } from './avatar';

/**
 * 招待コードのルール（#182）。DB（group_invite_codes.code の CHECK）と同じにする。
 * 英大文字と数字の8文字で、見間違えやすい 0/O・1/I/L は使わない。DB にはハイフンなしで持つ
 */
export const GROUP_INVITE_CODE_RULES = {
  LENGTH: 8,
  /** 使える文字（31文字） */
  ALPHABET: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
} as const;

/** グループに届いている参加申請（メンバーが承認・却下する前） */
export type GroupJoinRequest = {
  id: string;
  requesterId: string;
  publicId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  requestedAt: string;
};

/** 自分が送っている参加申請（承認・却下される前） */
export type MyGroupJoinRequest = {
  id: string;
  groupId: string;
  groupName: string;
  requestedAt: string;
};

/** 招待コードで参加申請を送った結果 */
export type JoinByCodeResult =
  /** 申請した */
  | { status: 'requested'; groupName: string }
  /** そのコードのグループがない（コードが違う・作り直されて使えない） */
  | { status: 'invalid_code' }
  /** もうそのグループのメンバー */
  | { status: 'already_member'; groupName: string }
  /** もうそのグループに申請している */
  | { status: 'already_requested'; groupName: string }
  /** コードの間違いが続いたので、しばらく送れない */
  | { status: 'rate_limited' }
  /** 自分がアカウントの削除を申し込んでいる */
  | { status: 'account_deletion_requested' };

/** 参加申請の操作が、申請やグループの状態のせいでできなかったとき */
export type GroupJoinRequestFailure =
  /** 申請がもうない（取り消された・ほかのメンバーが承認や却下を済ませた） */
  | 'join_request_not_found'
  /** 自分がグループのメンバーではない（抜けた・外された） */
  | 'not_group_member'
  /** 自分がアカウントの削除を申し込んでいる */
  | 'account_deletion_requested';

/** 招待コードを作り直した結果。作り直せたら新しいコード（ハイフンなし） */
export type RegenerateInviteCodeResult =
  | { ok: true; code: string }
  | { ok: false; reason: Exclude<GroupJoinRequestFailure, 'join_request_not_found'> };

export type GroupJoinRequestResult = { ok: true } | { ok: false; reason: GroupJoinRequestFailure };
