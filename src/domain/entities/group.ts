import type { AvatarConfig } from './avatar';
import type { IslandType, PresenceSource } from './island';

/** 参加しているグループ */
export type Group = {
  id: string;
  name: string;
  /** グループのアイコン画像の Storage パス（group-icons の <group_id>/<ファイル名>）。未設定は null */
  iconPath: string | null;
  /** メンバーの人数（自分を含む） */
  memberCount: number;
  /** 一覧に顔を出すメンバー（参加が古い順に GROUP_RULES.MEMBER_PREVIEW_COUNT 人まで。自分を含む） */
  memberPreviews: GroupMemberPreview[];
};

/** グループの一覧に出すメンバーの顔 */
export type GroupMemberPreview = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  /** プロフィール画像の Storage パス。未設定は null */
  imagePath: string | null;
};

/** グループのルール。groups.name の CHECK（前後の空白を除いて1〜30文字）と同じにする */
export const GROUP_RULES = {
  NAME_MAX_LENGTH: 30,
  /** グループの一覧に顔を出すメンバーの人数 */
  MEMBER_PREVIEW_COUNT: 4,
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
   * null の人は漂流として見せる（#63）
   */
  presence: { islandType: IslandType; updatedAt: string; source: PresenceSource } | null;
};

/** 島の画面で Realtime 購読から受け取る変化 */
export type IslandChangeEvent =
  | {
      type: 'subscribed';
      groupId: string;
    }
  | {
      type: 'presence_updated';
      userId: string;
      islandType: IslandType;
      updatedAt: string;
      source: PresenceSource;
    }
  | {
      type: 'member_changed';
      groupId: string;
    }
  | {
      type: 'member_removed';
      groupId: string;
      userId: string;
    };
