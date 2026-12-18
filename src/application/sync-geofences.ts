import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

type SyncGeofencesDeps = {
  placeRepository: PlaceRepository;
  geofenceRepository: GeofenceRepository;
};

/**
 * `userId` の人の家・学校を、ジオフェンスで見張るように登録し直すユースケース（#71）。
 * アプリを開いたとき・ログイン中の人が替わったとき・「常に許可」をもらったときに呼ぶ。
 * 「常に許可」がなければ何もしない
 */
export function createSyncGeofences(deps: SyncGeofencesDeps) {
  return async (userId: string): Promise<void> => {
    const places = await deps.placeRepository.getRegisteredPlaces(userId);
    await deps.geofenceRepository.startMonitoring(places);
  };
}
