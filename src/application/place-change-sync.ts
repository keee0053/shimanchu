import type { Coordinates, RegisteredPlaces } from '@/domain/entities/island';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

import type { SyncGeofences } from './sync-geofences';
import type { UpdateMyLocationInput, UpdateMyLocationResult } from './update-my-location';

export type PlaceChangeDeps = {
  placeRepository: PlaceRepository;
  updateMyLocation: (input: UpdateMyLocationInput) => Promise<UpdateMyLocationResult>;
  /** 場所が変わったら、見張る家・学校（ジオフェンス）も登録し直す（#71） */
  syncGeofences: SyncGeofences;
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
  deps: Pick<PlaceChangeDeps, 'updateMyLocation' | 'syncGeofences'>,
  options: {
    /** 操作を受け付けた時点のユーザー。この人として島を判定し直す */
    userId: string;
    mutatePlaces: () => Promise<RegisteredPlaces>;
    coords?: Coordinates;
    onPlacesUpdated?: (places: RegisteredPlaces) => void;
  },
): Promise<PlaceChangeResult> {
  // 保存・削除を待っている間に見張りを止めたら（パスワードの再設定に移ったなど）、終わったあとに見張りを始めない
  const ticket = deps.syncGeofences.capture();
  const places = await options.mutatePlaces();
  options.onPlacesUpdated?.(places);
  try {
    // 「常に許可」がなければ何もしない
    await deps.syncGeofences(options.userId, ticket);
  } catch {
    // 見張りを始められなくても、アプリを開いている間の判定はこれまでどおり動く
  }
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
