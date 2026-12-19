import type { RegisteredPlaces } from '../entities/island';

/** 家・学校の出入りを OS に見張ってもらう（ジオフェンス。#71） */
export type GeofenceRepository = {
  /**
   * 「常に許可」を求める説明を出してよいか。この端末でまだ聞いておらず、まだ決まっていないときだけ true。
   * 説明を閉じられたときも聞いたことにする（場所を保存するたびに出さないため）
   */
  shouldAskBackgroundPermission(): Promise<boolean>;
  /** 「常に許可」の説明を出したことを、この端末に覚える */
  markBackgroundPermissionAsked(): Promise<void>;
  /** 「常に許可」を求める。先に「使用中のみ許可」も求める。許可されたら true */
  requestBackgroundPermission(): Promise<boolean>;
  /**
   * `userId` の人が登録した家・学校を見張る（登録し直す）。場所がなければ見張りをやめる。
   * 見張りには `userId` の人のものだと分かる印を付け、出入りの知らせはその人がログインしているときだけ島に反映する。
   * 「常に許可」がなければ何もしない
   */
  startMonitoring(userId: string, places: RegisteredPlaces): Promise<void>;
  /**
   * `userId` の人の今の家・学校（`places`）を、そのとおりに見張っているか。
   * 見張りが前の場所のまま・止まっているときは false（アプリで判定した島の更新元を決めるのに使う）
   */
  isMonitoring(userId: string, places: RegisteredPlaces): Promise<boolean>;
  /** 見張りをやめる（ログアウトしたときなど） */
  stopMonitoring(): Promise<void>;
};
