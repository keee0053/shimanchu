import {
  type Coordinates,
  DRIFTING_THRESHOLD_MS,
  GEOFENCE_DRIFTING_THRESHOLD_MS,
  ISLAND_EXIT_MARGIN_METERS,
  type IslandType,
  type PlaceIslandType,
  type PresenceSource,
  type RegisteredPlace,
  type RegisteredPlaces,
} from '../entities/island';

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * 2点間の距離（メートル）を Haversine 公式で計算する
 */
export function calculateDistanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLon = Math.sin(dLon / 2);
  const h = sinHalfLat * sinHalfLat + Math.cos(lat1) * Math.cos(lat2) * sinHalfLon * sinHalfLon;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

function getDistanceIfInside(
  coords: Coordinates,
  place: RegisteredPlace | null,
  isCurrentlyHere: boolean,
): number | null {
  if (!place) return null;
  const distance = calculateDistanceMeters(coords, place.coordinates);
  const effectiveRadius = place.radius + (isCurrentlyHere ? ISLAND_EXIT_MARGIN_METERS : 0);
  return distance <= effectiveRadius ? distance : null;
}

/**
 * 現在地と登録済みの場所（家・学校）から、今いる島を判定する純粋関数
 * - 位置が取れない・権限がない（coords が null）ときは 'drifting'
 * - 登録した点から半径以内ならその島（出るときは半径 + ISLAND_EXIT_MARGIN_METERS で判定）
 * - 家と学校の範囲が重なっているときは、中心が近い方の島にする
 * - どちらにも入らなければ 'outside'
 */
export function detectIsland(
  coords: Coordinates | null,
  places: RegisteredPlaces,
  currentIsland?: IslandType | null,
): IslandType {
  if (!coords || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) {
    return 'drifting';
  }

  const homeDistance = getDistanceIfInside(coords, places.home, currentIsland === 'home');
  const schoolDistance = getDistanceIfInside(coords, places.school, currentIsland === 'school');

  if (homeDistance !== null && schoolDistance !== null) {
    return homeDistance <= schoolDistance ? 'home' : 'school';
  }
  if (homeDistance !== null) {
    return 'home';
  }
  if (schoolDistance !== null) {
    return 'school';
  }
  return 'outside';
}

/**
 * 最終更新日時（updated_at）から、漂流扱いになるだけ時間がたったかを判定する。
 * - ふつうは1時間（DRIFTING_THRESHOLD_MS）
 * - ジオフェンスで家・学校に入った人は24時間（GEOFENCE_DRIFTING_THRESHOLD_MS。出たと知らせが来るまで島にいるとみなす。#71）
 */
export function isDriftingByInactivity(
  updatedAt: string | Date,
  now: Date = new Date(),
  islandType?: IslandType,
  source: PresenceSource = 'app',
): boolean {
  const updatedTime =
    typeof updatedAt === 'string' ? new Date(updatedAt).getTime() : updatedAt.getTime();
  if (!Number.isFinite(updatedTime)) {
    return true;
  }
  const insidePlaceByGeofence =
    source === 'geofence' && (islandType === 'home' || islandType === 'school');
  const threshold = insidePlaceByGeofence ? GEOFENCE_DRIFTING_THRESHOLD_MS : DRIFTING_THRESHOLD_MS;
  return now.getTime() - updatedTime >= threshold;
}

/**
 * 保存されている島の種類と最終更新日時から、画面に表示する島の種類を決める
 */
export function resolveDisplayedIsland(
  islandType: IslandType,
  updatedAt: string | Date,
  now: Date = new Date(),
  source: PresenceSource = 'app',
): IslandType {
  if (islandType === 'drifting' || isDriftingByInactivity(updatedAt, now, islandType, source)) {
    return 'drifting';
  }
  return islandType;
}

/**
 * 相手の島の情報から、画面に表示する島の種類を決める（#63）。
 * 島を見せてもらえていない（共有を止められている）・まだ島を保存していない相手（presence が null）は漂流にする。
 * 位置が取れない人・アプリを閉じている人と同じに見せて、共有を止めていることが相手に分からないようにする
 */
export function resolveDisplayedPresence(
  presence: { islandType: IslandType; updatedAt: string | Date; source?: PresenceSource } | null,
  now: Date = new Date(),
): IslandType {
  if (!presence) {
    return 'drifting';
  }
  return resolveDisplayedIsland(presence.islandType, presence.updatedAt, now, presence.source);
}

/**
 * 自分の島として表示する値を、端末の最新の判定とサーバーに保存されている値のうち新しい方から選ぶ（#71）。
 * アプリを閉じている間にジオフェンスで保存した島や、ほかの端末で保存した島は、サーバーの方が新しくなる。
 * 同じ時刻ならサーバーの値を使う。どちらもなければ null
 */
export function pickLatestPresence<
  Device extends { updatedAt: string | Date },
  Server extends { updatedAt: string | Date },
>(device: Device | null, server: Server | null): Device | Server | null {
  if (!device) return server;
  if (!server) return device;
  return new Date(device.updatedAt).getTime() > new Date(server.updatedAt).getTime()
    ? device
    : server;
}

/**
 * アプリで判定した島を保存するときの更新元を決める（#71）。
 * 家・学校をジオフェンスで見張っている間に、その場所の半径の中にいると判定したら 'geofence' にする。
 * 家でアプリを閉じても、出たときはジオフェンスの知らせが来るので、1時間で漂流にしなくてよい。
 * 出るときの余裕（ISLAND_EXIT_MARGIN_METERS）の中だけで家・学校にいるときは 'app' にする。
 * OS は半径で見張っていて、もう出たとみなしているので、このあと出ても知らせが来ないため。
 * それ以外（外出中・漂流・見張っていない）も 'app'
 */
export function decidePresenceSourceFromApp(input: {
  islandType: IslandType;
  coords: Coordinates | null;
  places: RegisteredPlaces;
  isWatchingPlaces: boolean;
}): PresenceSource {
  const { islandType, coords, places, isWatchingPlaces } = input;
  if (!isWatchingPlaces || !coords || (islandType !== 'home' && islandType !== 'school')) {
    return 'app';
  }
  const place = places[islandType];
  return place && calculateDistanceMeters(coords, place.coordinates) <= place.radius
    ? 'geofence'
    : 'app';
}

/** ジオフェンスの知らせ（#71）。どの場所に入ったか・出たか */
export type GeofenceEvent = { type: 'enter' | 'exit'; place: PlaceIslandType };

/**
 * ジオフェンスの知らせから、保存する島を決める（#71）。保存しないときは null。
 * - 入ったら、その場所の島
 * - 出たら外出中。ただし今の島がその場所でなければ何もしない
 *   （家と学校の範囲が重なっていて、学校に入ったあとに家から出た、などで外出中にしないため）
 */
export function decideIslandFromGeofence(
  event: GeofenceEvent,
  currentIsland: IslandType | null,
): IslandType | null {
  if (event.type === 'enter') {
    return event.place;
  }
  return currentIsland === event.place ? 'outside' : null;
}
