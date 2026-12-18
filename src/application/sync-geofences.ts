import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

type SyncGeofencesDeps = {
  placeRepository: PlaceRepository;
  geofenceRepository: GeofenceRepository;
};

/**
 * `userId` の人の家・学校を、ジオフェンスで見張るように登録し直すユースケース（#71）。
 * アプリを開いたとき・ログイン中の人が替わったとき・「常に許可」をもらったときに呼ぶ。
 * 「常に許可」がなければ何もしない。
 * `stop()` で見張りをやめる（ログアウト・アカウント切り替え・パスワードの再設定中）。
 * 登録した場所を読んでいる間に、止めた・別の人で登録し直したときは、古い方の場所を登録しない
 */
export function createSyncGeofences(deps: SyncGeofencesDeps) {
  // 呼ぶたびに進める番号。場所を読み終えたときに変わっていたら、そのあとに別の操作があった
  let generation = 0;

  const syncGeofences = async (userId: string): Promise<void> => {
    const current = ++generation;
    const places = await deps.placeRepository.getRegisteredPlaces(userId);
    if (current !== generation) return;
    await deps.geofenceRepository.startMonitoring(places);
  };

  const stop = async (): Promise<void> => {
    generation += 1;
    await deps.geofenceRepository.stopMonitoring();
  };

  return Object.assign(syncGeofences, { stop });
}
