import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import {
  PLACE_ISLAND_TYPES,
  type PlaceIslandType,
  type RegisteredPlaces,
} from '@/domain/entities/island';
import type { GeofenceRepository } from '@/domain/repositories/geofence-repository';

import { GEOFENCE_TASK_NAME } from './constants';

/**
 * 「常に許可」の説明を出したことを覚えるキー。
 * iOS は「使用中のみ」にした人の「常に許可」の状態を、アプリを起動し直すと「まだ決まっていない」と返す。
 * OS の確認は一度しか出ないので、OS の状態だけで決めると、許可しても何も起きない説明を出し続けてしまう
 */
const BACKGROUND_PERMISSION_ASKED_KEY = 'shimanchu:background_location_asked_v1';

/**
 * 見張りの開始・停止を、呼んだ順に1つずつ行う。
 * 並べないと、前の人の停止があとから届いて、次の人の見張りを消してしまうことがある
 */
let operationQueue: Promise<unknown> = Promise.resolve();
function enqueue(operation: () => Promise<void>): Promise<void> {
  const next = operationQueue.then(operation, operation);
  operationQueue = next.catch(() => undefined);
  return next;
}

/**
 * 見張る場所に付ける名前。'home:<ユーザー ID>' のように、どの場所か・誰の場所かを入れる。
 * 知らせを受け取ったタスクで、ログイン中の人の見張りかを確かめる（前の人の見張りが残っていても、次の人の島にしない）
 */
function toRegionIdentifier(place: PlaceIslandType, userId: string): string {
  return `${place}:${userId}`;
}

/** 見張る場所の名前から、どの場所か・誰の場所かを取り出す。読めなければ null */
export function parseRegionIdentifier(
  identifier: string | undefined,
): { place: PlaceIslandType; userId: string } | null {
  const [place, userId, ...rest] = (identifier ?? '').split(':');
  if (rest.length > 0 || !userId || !(PLACE_ISLAND_TYPES as readonly string[]).includes(place)) {
    return null;
  }
  return { place: place as PlaceIslandType, userId };
}

/** `userId` の人の家・学校のうち、登録してある場所を見張る範囲にする */
function toRegions(userId: string, places: RegisteredPlaces): Location.LocationRegion[] {
  return PLACE_ISLAND_TYPES.flatMap((type) => {
    const place = places[type];
    return place
      ? [
          {
            identifier: toRegionIdentifier(type, userId),
            latitude: place.coordinates.latitude,
            longitude: place.coordinates.longitude,
            radius: place.radius,
            notifyOnEnter: true,
            notifyOnExit: true,
          },
        ]
      : [];
  });
}

/**
 * 見張りを止めるよう頼まれてから、次に見張りを始めるまで true。
 * 止めている間（パスワードの再設定中など）は、OS の見張りを止め終わる前・止められなかったときに知らせが届いても、
 * タスクで島を保存しない（#141）
 */
let paused = false;
// 止めるよう頼まれた回数。見張りを始める順番が来たときに変わっていたら、そのあとに止めるよう頼まれている
let stopRequestCount = 0;

/** 見張りを止めている間か（知らせを受け取るタスクで、島を保存してよいかを確かめる） */
export function isGeofencePaused(): boolean {
  return paused;
}

/** 見張る場所を比べるための文字列（同じ場所・半径なら同じになる） */
function toRegionsKey(regions: readonly Location.LocationRegion[]): string {
  return JSON.stringify(
    regions.map((r) => [r.identifier ?? null, r.latitude, r.longitude, r.radius]),
  );
}

/**
 * 今と同じ場所をすでに見張っているか。
 * 見張りを登録し直すと、iOS は今いるかどうかを「入った・出た」として送り直すので、変わっていなければ登録し直さない
 */
async function isAlreadyMonitoring(regions: Location.LocationRegion[]): Promise<boolean> {
  if (!(await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME))) return false;
  const options = await TaskManager.getTaskOptionsAsync<{ regions?: Location.LocationRegion[] }>(
    GEOFENCE_TASK_NAME,
  );
  return toRegionsKey(options?.regions ?? []) === toRegionsKey(regions);
}

async function stopIfStarted() {
  if (await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME)) {
    await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
  }
}

export const expoGeofenceRepository: GeofenceRepository = {
  async shouldAskBackgroundPermission() {
    try {
      if ((await AsyncStorage.getItem(BACKGROUND_PERMISSION_ASKED_KEY)) !== null) return false;
      const { status } = await Location.getBackgroundPermissionsAsync();
      return status === Location.PermissionStatus.UNDETERMINED;
    } catch {
      return false;
    }
  },

  async markBackgroundPermissionAsked() {
    try {
      await AsyncStorage.setItem(BACKGROUND_PERMISSION_ASKED_KEY, new Date().toISOString());
    } catch {
      // 覚えられなくても、次に場所を保存したときにもう一度聞くだけ
    }
  },

  async requestBackgroundPermission() {
    try {
      // 「常に許可」は、先に「使用中のみ許可」がないと求められない
      const foreground = await Location.requestForegroundPermissionsAsync();
      if (!foreground.granted) return false;
      const background = await Location.requestBackgroundPermissionsAsync();
      return background.granted;
    } catch {
      return false;
    }
  },

  startMonitoring(userId, places) {
    const seenStopRequestCount = stopRequestCount;
    return enqueue(async () => {
      // 頼んだあとに止めるよう頼まれていたら、始めない（止めるまでの間に見張りが動かないように）
      if (seenStopRequestCount !== stopRequestCount) return;
      paused = false;
      try {
        const { granted } = await Location.getBackgroundPermissionsAsync();
        if (!granted) return;
        const regions = toRegions(userId, places);
        if (regions.length === 0) {
          await stopIfStarted();
          return;
        }
        if (await isAlreadyMonitoring(regions)) return;
        // 同じタスク名で呼び直すと、見張る場所が置き換わる
        await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, regions);
      } catch {
        // 置き換えられなかったときは、前の場所（変える前・消した家や学校）の見張りが残らないよう止める。
        // 見張りがなくても、アプリを開いている間の判定はこれまでどおり動く
        await stopIfStarted().catch(() => undefined);
      }
    });
  },

  async isMonitoring(userId, places) {
    try {
      const regions = toRegions(userId, places);
      return regions.length > 0 && (await isAlreadyMonitoring(regions));
    } catch {
      return false;
    }
  },

  stopMonitoring() {
    stopRequestCount += 1;
    paused = true;
    return enqueue(async () => {
      try {
        await stopIfStarted();
      } catch {
        // すでに止まっているなど
      }
    });
  },
};
