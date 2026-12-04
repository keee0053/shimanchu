/** 参加しているグループ */
export type Group = {
  id: string;
  name: string;
  /** メンバーの人数（自分を含む） */
  memberCount: number;
};
