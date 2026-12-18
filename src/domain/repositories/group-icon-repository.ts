import type { UploadProfileImageInput } from './profile-image-repository';

export type GroupIconStorageRepository = {
  uploadGroupIcon(groupId: string, input: UploadProfileImageInput): Promise<string>;
  /** グループの `groups.icon_path` を更新する（オーナーのみ許可） */
  updateGroupIconPath(groupId: string, iconPath: string | null): Promise<void>;
  getSignedGroupIconUrl(iconPath: string): Promise<string>;
  deleteGroupIcon(iconPath: string): Promise<void>;
};
