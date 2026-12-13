import type {
  FriendOfFriendCandidate,
  GroupInvitationResult,
  InviteePerson,
  PendingGroupInvitation,
  ReceivedGroupInvitation,
} from '../entities/group-invitation';

export type GroupInvitationRepository = {
  /** 自分に届いている招待（承認・辞退の前）。新しい順 */
  findReceived(): Promise<ReceivedGroupInvitation[]>;
  /** グループから送っている招待（相手が承認・辞退する前）。グループのメンバーだけが読める */
  findPending(groupId: string): Promise<PendingGroupInvitation[]>;
  /** グループの「友達の友達」の候補（非表示にした人を除く） */
  findFriendOfFriendCandidates(groupId: string): Promise<FriendOfFriendCandidate[]>;
  /** グループで非表示にした「友達の友達」の候補。非表示にしたのが新しい順 */
  findDismissedCandidates(groupId: string): Promise<InviteePerson[]>;

  /** 招待を送る。同じ人に送っている招待があれば、新しく作らない */
  send(groupId: string, inviteeId: string): Promise<GroupInvitationResult>;
  /** 届いた招待を承認して、グループに参加する */
  accept(invitationId: string): Promise<GroupInvitationResult>;
  /** 届いた招待を辞退する */
  decline(invitationId: string): Promise<GroupInvitationResult>;
  /** 自分が送った招待を取り消す */
  cancel(invitationId: string): Promise<GroupInvitationResult>;

  /** 「友達の友達」の候補を非表示にする。グループのメンバー全員の候補から消える */
  dismissCandidate(groupId: string, userId: string): Promise<void>;
  /** 候補の非表示を取り消す */
  restoreCandidate(groupId: string, userId: string): Promise<void>;
};
