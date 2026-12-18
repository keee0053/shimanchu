import type { IslandType, PresenceSource, UserPresence } from '../entities/island';

export type PresenceRepository = {
  findMyPresence(): Promise<UserPresence | null>;
  /**
   * `userId` の人の島として保存する。判定を始めた時点のユーザーを渡す（#110）。
   * ログイン中の人が `userId` の人でなくなっていたら保存せず、null を返す。
   * `source` は更新元（アプリの判定は 'app'、ジオフェンスの出入りは 'geofence'。#71）
   */
  saveMyIsland(
    userId: string,
    islandType: IslandType,
    source?: PresenceSource,
  ): Promise<UserPresence | null>;
};
