import type { PlaceIslandType, RegisteredPlace, RegisteredPlaces } from '../entities/island';

export type PlaceRepository = {
  /** `userId` の人の登録場所 */
  getRegisteredPlaces(userId: string): Promise<RegisteredPlaces>;
  /** `userId` の人の場所に保存する。操作を受け付けた時点のユーザーを渡す（#110） */
  saveRegisteredPlace(
    userId: string,
    type: PlaceIslandType,
    place: RegisteredPlace,
  ): Promise<RegisteredPlaces>;
  /** `userId` の人の場所から削除する。操作を受け付けた時点のユーザーを渡す（#110） */
  removeRegisteredPlace(userId: string, type: PlaceIslandType): Promise<RegisteredPlaces>;
  clearRegisteredPlaces(userId: string): Promise<void>;
};
