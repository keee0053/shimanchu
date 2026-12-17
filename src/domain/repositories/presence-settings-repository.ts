import type { PresenceSettings } from '../entities/presence-settings';

/** 島の公開設定を読み書きするリポジトリ */
export interface PresenceSettingsRepository {
  findSettings(): Promise<PresenceSettings>;
  updateShareWithFriends(userId: string, shareWithFriends: boolean): Promise<void>;
  updateShareWithNonFriends(userId: string, shareWithNonFriends: boolean): Promise<void>;
}
