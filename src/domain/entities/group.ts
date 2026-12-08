import type { AvatarConfig } from './avatar';
import type { IslandType } from './island';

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

/** グループのメンバーの役割 */
export const GROUP_MEMBER_ROLES = ['owner', 'member'] as const;
export type GroupMemberRole = (typeof GROUP_MEMBER_ROLES)[number];

/** グループのメンバーと、今いる島 */
export type GroupMember = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  role: GroupMemberRole;
  /**
   * 今いる島（保存されている値）。島を見せてもらえていない相手は null（RLS で返らない）。
   * null の人は島に出さない（#63）
   */
  presence: { islandType: IslandType; updatedAt: string } | null;
};
