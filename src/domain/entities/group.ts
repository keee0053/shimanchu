/** 参加しているグループ */
export type Group = {
  id: string;
  name: string;
  /** メンバーの人数（自分を含む） */
  memberCount: number;
};

/** グループのルール。groups.name の CHECK（前後の空白を除いて1〜30文字）と同じにする */
export const GROUP_RULES = {
  NAME_MAX_LENGTH: 30,
} as const;
