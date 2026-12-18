import type { UploadProfileImageInput } from './profile-image-repository';

export type GroupIconStorageRepository = {
  uploadGroupIcon(groupId: string, input: UploadProfileImageInput): Promise<string>;
  /** グループの現在の `groups.icon_path` を取得する */
  getGroupIconPath(groupId: string): Promise<string | null>;
  /** グループの `groups.icon_path` を、期待する旧パスと一致するときだけ更新する（オーナーのみ許可） */
  updateGroupIconPath(
    groupId: string,
    iconPath: string | null,
    expectedCurrentIconPath: string | null,
  ): Promise<void>;
  getSignedGroupIconUrl(iconPath: string): Promise<string>;
  deleteGroupIcon(iconPath: string): Promise<void>;
};
