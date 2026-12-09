import type { PresenceSettings } from '../entities/presence-settings';

/** 島の公開設定を読み書きするリポジトリ */
export interface PresenceSettingsRepository {
  findSettings(): Promise<PresenceSettings>;
  updateFriendSharePresence(
    userId: string,
    friendId: string,
    sharePresence: boolean,
  ): Promise<void>;
  updateShareWithNonFriends(userId: string, shareWithNonFriends: boolean): Promise<void>;
  updateNonFriendOverride(
    userId: string,
    targetUserId: string,
    visible: boolean | null,
  ): Promise<void>;
}
