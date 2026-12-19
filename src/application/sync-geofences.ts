import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

type SyncGeofencesDeps = {
  placeRepository: PlaceRepository;
  geofenceRepository: GeofenceRepository;
};

/** `syncGeofences.capture()` で覚えた、その時点で見張りを止めた回数 */
export type GeofenceSyncTicket = number;

/**
 * `userId` の人の家・学校を、ジオフェンスで見張るように登録し直すユースケース（#71）。
 * アプリを開いたとき・ログイン中の人が替わったとき・家や学校を変えたとき・「常に許可」をもらったときに呼ぶ。
 * 「常に許可」がなければ何もしない。
 * `stop()` で見張りをやめる（ログアウト・アカウント切り替え・パスワードの再設定中）。
 * 登録した場所を読んでいる間に、止めた・別の人で登録し直したときは、古い方の場所を登録しない。
 *
 * 場所の保存や許可を待ってから登録し直すときは、操作を始めたときに `capture()` で覚えた値を `ticket` に渡す。
 * 待っている間に止めていたら（パスワードの再設定に移った・ログイン中の人が替わった）、登録し直さない。
 * 登録し直したら true を返す
 */
export function createSyncGeofences(deps: SyncGeofencesDeps) {
  // 呼ぶたびに進める番号。場所を読み終えたときに変わっていたら、そのあとに別の登録し直しがあった
  let requestCount = 0;
  // 見張りを止めるたびに進める番号。操作を始めたときから変わっていたら、そのあとに止めた
  let stopCount = 0;

  const syncGeofences = async (
    userId: string,
    ticket: GeofenceSyncTicket = stopCount,
  ): Promise<boolean> => {
    if (ticket !== stopCount) return false;
    const request = ++requestCount;
    const places = await deps.placeRepository.getRegisteredPlaces(userId);
    if (request !== requestCount || ticket !== stopCount) return false;
    await deps.geofenceRepository.startMonitoring(userId, places);
    return true;
  };

  const capture = (): GeofenceSyncTicket => stopCount;

  const stop = async (): Promise<void> => {
    stopCount += 1;
    requestCount += 1;
    await deps.geofenceRepository.stopMonitoring();
  };

  return Object.assign(syncGeofences, { capture, stop });
}

export type SyncGeofences = ReturnType<typeof createSyncGeofences>;
