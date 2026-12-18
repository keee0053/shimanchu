import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';

import { PLACE_ISLAND_TYPES, type PlaceIslandType } from '@/domain/entities/island';
import { decideIslandFromGeofence } from '@/domain/services/island';
import { findCurrentUserId } from '@/infrastructure/supabase/current-user';
import { supabasePresenceRepository } from '@/infrastructure/supabase/presence-repository';

import { GEOFENCE_TASK_NAME } from './constants';

type GeofenceTaskData = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

function toPlace(identifier: string | undefined): PlaceIslandType | null {
  return (PLACE_ISLAND_TYPES as readonly string[]).includes(identifier ?? '')
    ? (identifier as PlaceIslandType)
    : null;
}

/**
 * 家・学校の出入りを受け取るタスク（#71）。
 * アプリが閉じていても OS が呼ぶので、画面（コンポーネント）がなくても動くようにファイルのいちばん外側で定義する。
 * 座標は受け取っても送らない。保存するのは島の種類と更新元（geofence）だけ。座標はログにも出さない
 */
TaskManager.defineTask<GeofenceTaskData>(GEOFENCE_TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  // アプリを開いている間は、アプリの判定（出るときに余裕を持たせている）に任せる。
  // 両方で保存すると、範囲の境目で食い違ったときにあとから届いた方で島が変わってしまう
  if (AppState.currentState === 'active') return;
  const place = toPlace(data.region.identifier);
  if (!place) return;
  const type =
    data.eventType === Location.GeofencingEventType.Enter
      ? 'enter'
      : data.eventType === Location.GeofencingEventType.Exit
        ? 'exit'
        : null;
  if (!type) return;

  try {
    const userId = await findCurrentUserId();
    if (!userId) return;
    // 出たときは、今の島がその場所のときだけ外出中にする（範囲が重なっているときのため）
    const current = type === 'exit' ? await supabasePresenceRepository.findMyPresence() : null;
    const island = decideIslandFromGeofence({ type, place }, current?.islandType ?? null);
    if (!island) return;
    await supabasePresenceRepository.saveMyIsland(userId, island, 'geofence');
  } catch {
    // 通信できないときは保存しない。次の出入りか、アプリを開いたときの判定で直る
  }
});
