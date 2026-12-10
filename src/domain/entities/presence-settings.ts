import type { AvatarConfig } from './avatar';

/** 友達ごとの島の公開設定（#31） */
export type FriendPresenceSetting = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  sharePresence: boolean;
};

/** 友達ではないグループメンバー1人ずつの島の公開上書き設定（#31 #67） */
export type NonFriendPresenceMember = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
  /** true = 見せる / false = 見せない / null = 全体の設定に従う */
  overrideVisible: boolean | null;
};

/** グループメンバーの識別・表示情報（友達ではないメンバー一覧の組み立てに使う） */
export type GroupMemberIdentity = {
  userId: string;
  displayName: string;
  avatarConfig: AvatarConfig;
};

/** 島の公開設定一式 */
export type PresenceSettings = {
  friends: FriendPresenceSetting[];
  /** true = 見せる / false = 見せない / null = 未設定（見せない） */
  shareWithNonFriends: boolean | null;
  nonFriendMembers: NonFriendPresenceMember[];
};
