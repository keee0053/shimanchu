import type {
  Coordinates,
  IslandType,
  PresenceSource,
  UserPresence,
} from '@/domain/entities/island';
import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';
import type { LocationRepository } from '@/domain/repositories/location-repository';
import type { PlaceRepository } from '@/domain/repositories/place-repository';
import type { PresenceRepository } from '@/domain/repositories/presence-repository';
import { decidePresenceSourceFromApp, detectIsland } from '@/domain/services/island';

type UpdateMyLocationDeps = {
  locationRepository: LocationRepository;
  placeRepository: PlaceRepository;
  presenceRepository: PresenceRepository;
  /** 家・学校をジオフェンスで見張っているかで、保存する更新元を決める（#71） */
  geofenceRepository: Pick<GeofenceRepository, 'isMonitoring'>;
};

export type UpdateMyLocationInput = {
  /** 判定を始めた時点のユーザー。この人の登録場所で判定し、この人の島として保存する（#110） */
  userId: string;
  coords?: Coordinates | null;
  requestPermission?: boolean;
};

export type UpdateMyLocationResult = {
  islandType: IslandType;
  updatedAt: string;
  /** 保存した更新元（#71）。漂流までの時間の判定に使う */
  source: PresenceSource;
  presence: UserPresence | null;
};

/**
 * 現在地を取得し、登録済みの場所（家・学校）から島を判定して user_presence に保存するユースケース。
 * `reset()` で、直前に判定した島を忘れる（ログアウト・アカウント切り替えのとき）
 */
export function createUpdateMyLocation(deps: UpdateMyLocationDeps) {
  let operationQueue: Promise<unknown> = Promise.resolve();
  // 直前に判定した島。ログアウト・アカウント切り替えのときは reset で消す（前の人の島を引き継がない）
  let lastResolvedIsland: IslandType | null = null;

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = operationQueue.then(operation, operation);
    operationQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  const updateMyLocation = (input: UpdateMyLocationInput): Promise<UpdateMyLocationResult> =>
    enqueue(async () => {
      let coords: Coordinates | null = null;
      if (input.coords !== undefined) {
        coords = input.coords;
      } else {
        try {
          coords = await deps.locationRepository.getCurrentPosition({
            requestPermission: input.requestPermission === true,
          });
        } catch {
          coords = null;
        }
      }

      const places = await deps.placeRepository.getRegisteredPlaces(input.userId);
      const islandType = detectIsland(coords, places, lastResolvedIsland);
      const source = decidePresenceSourceFromApp({
        islandType,
        coords,
        places,
        isWatchingPlaces: await deps.geofenceRepository.isMonitoring(input.userId, places),
      });
      const presence = await deps.presenceRepository.saveMyIsland(input.userId, islandType, source);
      // 保存できたときだけ覚える。保存されなかった（判定の間に別の人に替わっていた）ときに覚えると、
      // reset のあとに前の人の島が残り、次の人の判定に使われてしまう
      if (presence) {
        lastResolvedIsland = islandType;
      }

      return {
        islandType,
        updatedAt: presence?.updatedAt ?? new Date().toISOString(),
        source,
        presence,
      };
    });

  /** 直前に判定した島を忘れる。実行中の判定が終わってから消す */
  const reset = (): Promise<void> =>
    enqueue(async () => {
      lastResolvedIsland = null;
    });

  return Object.assign(updateMyLocation, { reset });
}
