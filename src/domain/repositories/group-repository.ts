import type { Group, GroupMember, IslandChangeEvent } from '../entities/group';

export type GroupRepository = {
  /** ログイン中のユーザーが参加しているグループ。参加が新しい順。招待されているだけのグループは含めない */
  findMine(): Promise<Group[]>;
  /** グループを作成し、ログイン中のユーザーをオーナーとして追加する。作成したグループの ID を返す */
  create(name: string): Promise<string>;
  /**
   * グループのメンバーと、今いる島。島を見せてもらえていない相手の島は null（RLS で返らない）。
   * 自分が参加していないグループでは空になる
   */
  findMembers(groupId: string): Promise<GroupMember[]>;
  /** グループ名を変更する。オーナーだけができる（ほかの人が変更しようとするとエラー） */
  rename(groupId: string, name: string): Promise<void>;
  /** オーナーを同じグループのほかのメンバーに譲る。オーナーだけができる */
  transferOwnership(groupId: string, newOwnerId: string): Promise<void>;
  /** メンバーをグループから削除する。オーナーだけができ、自分は削除できない（退出は leave を使う） */
  removeMember(groupId: string, userId: string): Promise<void>;
  /**
   * グループから退出する。オーナーが抜けると、一番古くから参加しているメンバーに自動で譲られる。
   * 最後の1人が抜けるとグループは消える
   */
  leave(groupId: string): Promise<void>;
  /**
   * 島の画面を開いている間、user_presence と対象グループの group_members の変更を Realtime で購読する（#33 / #48）。
   * 戻り値の関数を呼ぶと購読を解除する
   */
  subscribeToIsland(groupId: string, onChange: (event: IslandChangeEvent) => void): () => void;
};
