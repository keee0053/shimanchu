import type { PlaceIslandType, RegisteredPlaces } from '@/domain/entities/island';

import {
  applyPlaceChangeAndSync,
  type PlaceChangeDeps,
  type PlaceChangeResult,
} from './place-change-sync';

type RemoveRegisteredPlaceInput = {
  /** 操作を受け付けた時点のユーザー。この人の場所から削除する */
  userId: string;
  type: PlaceIslandType;
  onPlacesUpdated?: (places: RegisteredPlaces) => void;
};

/**
 * 登録場所を端末から削除し、現在の島を再判定して同期するユースケース
 */
export function createRemoveRegisteredPlace(deps: PlaceChangeDeps) {
  return (input: RemoveRegisteredPlaceInput): Promise<PlaceChangeResult> =>
    applyPlaceChangeAndSync(deps, {
      userId: input.userId,
      mutatePlaces: () => deps.placeRepository.removeRegisteredPlace(input.userId, input.type),
      onPlacesUpdated: input.onPlacesUpdated,
    });
}
