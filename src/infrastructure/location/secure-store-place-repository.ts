import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import {
  EMPTY_REGISTERED_PLACES,
  PLACE_RADIUS_OPTIONS,
  type PlaceIslandType,
  type PlaceRadius,
  type RegisteredPlace,
  type RegisteredPlaces,
} from '@/domain/entities/island';
import type { PlaceRepository } from '@/domain/repositories/place-repository';

import { findCurrentUserId, requireCurrentUserId } from '../supabase/current-user';

/**
 * 家・学校の登録場所（座標）を端末の中だけに保存する（サーバーには送らない #46）。
 *
 * - ユーザーごとに別のキーに保存し、別のアカウントでログインしたときに前の人の場所を使わない（#94）
 * - iOS・Android: SecureStore に保存する（iOS はキーチェーン、Android は Keystore で暗号化される）。
 *   登録場所は2件で数百バイトなので、SecureStore の大きさの上限に収まる
 * - Web: SecureStore が使えないため AsyncStorage（localStorage）に保存する（認証セッションと同じ扱い #7）
 * - 座標はログに出さない
 */

// SecureStore のキーに使えるのは英数字と `.` `-` `_` だけ。ユーザー ID（UUID）はそのまま使える
const storageKey = (userId: string) => `registered_places_v2.${userId}`;

// 以前、全員共通のキーで AsyncStorage に平文で保存していた。誰の場所か分からないので引き継がずに消す（#94）
const LEGACY_STORAGE_KEY = 'shimanchu:registered_places_v1';

const storage =
  Platform.OS === 'web'
    ? {
        getItem: (key: string) => AsyncStorage.getItem(key),
        setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
      }
    : {
        getItem: (key: string) => SecureStore.getItemAsync(key),
        setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
      };

// 起動して最初の操作の前に、以前の平文のデータを消す
let operationQueue: Promise<unknown> = AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(
  () => undefined,
);

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(operation, operation);
  operationQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isValidPlaceRadius(value: unknown): value is PlaceRadius {
  return typeof value === 'number' && (PLACE_RADIUS_OPTIONS as readonly number[]).includes(value);
}

function parseRegisteredPlace(value: unknown): RegisteredPlace | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  const coords = candidate.coordinates as Record<string, unknown> | undefined;
  if (!coords || typeof coords !== 'object') {
    return null;
  }
  const latitude = coords.latitude;
  const longitude = coords.longitude;
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  if (!isValidPlaceRadius(candidate.radius)) {
    return null;
  }
  return {
    coordinates: { latitude, longitude },
    radius: candidate.radius,
  };
}

function parseRegisteredPlaces(raw: string | null): RegisteredPlaces {
  if (!raw) {
    return EMPTY_REGISTERED_PLACES;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return EMPTY_REGISTERED_PLACES;
    }
    return {
      home: parseRegisteredPlace(parsed.home),
      school: parseRegisteredPlace(parsed.school),
    };
  } catch {
    return EMPTY_REGISTERED_PLACES;
  }
}

// 表示のための読み込み
async function readRegisteredPlaces(userId: string): Promise<RegisteredPlaces> {
  let raw: string | null;
  try {
    raw = await storage.getItem(storageKey(userId));
  } catch {
    // Android でバックアップから戻した端末などでは読めない。登録していないのと同じに扱う（登録し直してもらう）
    return EMPTY_REGISTERED_PLACES;
  }
  return parseRegisteredPlaces(raw);
}

// 保存・削除は、受け付けた時点でログインしていた人の場所に行う。
// 順番が来たときに調べると、待っている間に別の人に替わったとき、前の人が指定した座標を次の人の場所に保存してしまう
function enqueueUpdate(
  type: PlaceIslandType,
  place: RegisteredPlace | null,
): Promise<RegisteredPlaces> {
  const userId = requireCurrentUserId('場所の登録');
  // 順番が来るまでの間、未処理のエラーとして警告されないようにする（エラーは下の await で返す）
  userId.catch(() => undefined);
  return enqueue(async () => updateRegisteredPlace(await userId, type, place));
}

async function updateRegisteredPlace(
  userId: string,
  type: PlaceIslandType,
  place: RegisteredPlace | null,
): Promise<RegisteredPlaces> {
  // 読めなかったときに未登録とみなして書き込むと、もう片方の場所を消してしまうので、エラーにして書き込まない
  const current = parseRegisteredPlaces(await storage.getItem(storageKey(userId)));
  const next: RegisteredPlaces = { ...current, [type]: place };
  await storage.setItem(storageKey(userId), JSON.stringify(next));
  return next;
}

export const secureStorePlaceRepository: PlaceRepository = {
  getRegisteredPlaces(): Promise<RegisteredPlaces> {
    return enqueue(async () => {
      // ログインしていないときは、誰の場所も使わない
      const userId = await findCurrentUserId();
      return userId ? readRegisteredPlaces(userId) : EMPTY_REGISTERED_PLACES;
    });
  },

  saveRegisteredPlace(type: PlaceIslandType, place: RegisteredPlace): Promise<RegisteredPlaces> {
    return enqueueUpdate(type, place);
  },

  removeRegisteredPlace(type: PlaceIslandType): Promise<RegisteredPlaces> {
    return enqueueUpdate(type, null);
  },
};
