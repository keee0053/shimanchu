import type { IslandType, UserPresence } from '../entities/island';

export type PresenceRepository = {
  findMyPresence(): Promise<UserPresence | null>;
  /**
   * `userId` の人の島として保存する。判定を始めた時点のユーザーを渡す（#110）。
   * ログイン中の人が `userId` の人でなくなっていたら保存せず、null を返す
   */
  saveMyIsland(userId: string, islandType: IslandType): Promise<UserPresence | null>;
};
