import type { RegisteredPlaces } from '../entities/island';

/** アプリを閉じていても使う位置情報（「常に許可」）の許可の状態 */
export type BackgroundLocationPermission = 'granted' | 'denied' | 'undetermined';

/** 家・学校の出入りを OS に見張ってもらう（ジオフェンス。#71） */
export type GeofenceRepository = {
  getBackgroundPermission(): Promise<BackgroundLocationPermission>;
  /** 「常に許可」を求める。先に「使用中のみ許可」も求める。許可されたら true */
  requestBackgroundPermission(): Promise<boolean>;
  /**
   * 登録した家・学校を見張る（登録し直す）。場所がなければ見張りをやめる。
   * 「常に許可」がなければ何もしない
   */
  startMonitoring(places: RegisteredPlaces): Promise<void>;
  /** 家・学校を見張っているか（アプリで判定した島の更新元を決めるのに使う） */
  isMonitoring(): Promise<boolean>;
  /** 見張りをやめる（ログアウトしたときなど） */
  stopMonitoring(): Promise<void>;
};
