import type { Coordinates, RegisteredPlaces } from '@/domain/entities/island';
import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

import type { UpdateMyLocationInput, UpdateMyLocationResult } from './update-my-location';

export type PlaceChangeDeps = {
  placeRepository: PlaceRepository;
  updateMyLocation: (input: UpdateMyLocationInput) => Promise<UpdateMyLocationResult>;
  /** 場所が変わったら、見張る家・学校（ジオフェンス）も登録し直す（#71） */
  geofenceRepository: GeofenceRepository;
};

export type PlaceChangeResult = {
  places: RegisteredPlaces;
  evaluation: UpdateMyLocationResult | null;
  syncFailed: boolean;
};

/**
 * 登録場所を変更（保存・削除）し、コールバック通知のうえで現在の島を再判定して同期する共通処理
 */
export async function applyPlaceChangeAndSync(
  deps: Pick<PlaceChangeDeps, 'updateMyLocation' | 'geofenceRepository'>,
  options: {
    /** 操作を受け付けた時点のユーザー。この人として島を判定し直す */
    userId: string;
    mutatePlaces: () => Promise<RegisteredPlaces>;
    coords?: Coordinates;
    onPlacesUpdated?: (places: RegisteredPlaces) => void;
  },
): Promise<PlaceChangeResult> {
  const places = await options.mutatePlaces();
  options.onPlacesUpdated?.(places);
  // 「常に許可」がなければ何もしない。失敗しても、アプリを開いている間の判定はこれまでどおり動く
  await deps.geofenceRepository.startMonitoring(places);
  try {
    const evaluation = await deps.updateMyLocation({
      userId: options.userId,
      coords: options.coords,
    });
    return { places, evaluation, syncFailed: false };
  } catch {
    return { places, evaluation: null, syncFailed: true };
  }
}
