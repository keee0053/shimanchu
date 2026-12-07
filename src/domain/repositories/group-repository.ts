import type { Group, GroupMember } from '../entities/group';

export type GroupRepository = {
  /** ログイン中のユーザーが参加しているグループ。参加が新しい順。招待されているだけのグループは含めない */
  findMine(): Promise<Group[]>;
  /**
   * グループのメンバーと、今いる島。島を見せてもらえていない相手の島は null（RLS で返らない）。
   * 自分が参加していないグループでは空になる
   */
  findMembers(groupId: string): Promise<GroupMember[]>;
};
