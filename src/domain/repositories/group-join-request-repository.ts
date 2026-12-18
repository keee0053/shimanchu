import type {
  GroupJoinRequest,
  GroupJoinRequestResult,
  JoinByCodeResult,
  MyGroupJoinRequest,
  RegenerateInviteCodeResult,
} from '../entities/group-join-request';

export type GroupJoinRequestRepository = {
  /** グループの招待コード（ハイフンなし）。まだなければ作って返す。グループのメンバーだけが読める */
  findInviteCode(groupId: string): Promise<string>;
  /** グループの招待コードを作り直す。古いコードと、古いコードで届いていた申請は使えなくなる */
  regenerateInviteCode(groupId: string): Promise<RegenerateInviteCodeResult>;
  /** グループに届いている参加申請（承認・却下の前）。グループのメンバーだけが読める */
  findPendingForGroup(groupId: string): Promise<GroupJoinRequest[]>;
  /** 自分が送っている参加申請（承認・却下の前） */
  findMine(): Promise<MyGroupJoinRequest[]>;

  /** 招待コードで参加申請を送る。コードは正規化してから渡す */
  requestByCode(code: string): Promise<JoinByCodeResult>;
  /** 自分が送った参加申請を取り消す */
  cancel(requestId: string): Promise<GroupJoinRequestResult>;
  /** 届いた参加申請を承認して、申請した人をグループに入れる */
  approve(requestId: string): Promise<GroupJoinRequestResult>;
  /** 届いた参加申請を却下する */
  reject(requestId: string): Promise<GroupJoinRequestResult>;
};
