import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';

import { decideIslandFromGeofence } from '@/domain/services/island';
import { findCurrentUserId } from '@/infrastructure/supabase/current-user';
import { supabasePresenceRepository } from '@/infrastructure/supabase/presence-repository';

import { GEOFENCE_TASK_NAME } from './constants';
import { isGeofencePaused, parseRegionIdentifier } from './expo-geofence-repository';

type GeofenceTaskData = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

/**
 * 家・学校の出入りを受け取るタスク（#71）。
 * アプリが閉じていても OS が呼ぶので、画面（コンポーネント）がなくても動くようにファイルのいちばん外側で定義する。
 * 座標は受け取っても送らない。保存するのは島の種類と更新元（geofence）だけ。座標はログにも出さない
 */
TaskManager.defineTask<GeofenceTaskData>(GEOFENCE_TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  // アプリを開いている間は、アプリの判定（出るときに余裕を持たせている）に任せる。
  // 両方で保存すると、範囲の境目で食い違ったときにあとから届いた方で島が変わってしまう。
  // 見張りを止めている間（パスワードの再設定中など）も保存しない（新しいパスワードを決める前に、島が友達に見えないように #141）
  if (AppState.currentState === 'active' || isGeofencePaused()) return;
  const region = parseRegionIdentifier(data.region.identifier);
  if (!region) return;
  const { place } = region;
  const type =
    data.eventType === Location.GeofencingEventType.Enter
      ? 'enter'
      : data.eventType === Location.GeofencingEventType.Exit
        ? 'exit'
        : null;
  if (!type) return;

  try {
    // ログイン中の人の見張りの知らせだけ反映する。止められずに残った前の人の見張り（同じ端末で別のアカウントに
    // 切り替えたときなど）の出入りを、今の人の島や移動履歴にしない
    const userId = await findCurrentUserId();
    if (!userId || userId !== region.userId) return;
    // 出たときは、今の島がその場所のときだけ外出中にする（範囲が重なっているときのため）
    const current = type === 'exit' ? await supabasePresenceRepository.findMyPresence() : null;
    const island = decideIslandFromGeofence({ type, place }, current?.islandType ?? null);
    if (!island) return;
    await supabasePresenceRepository.saveMyIsland(userId, island, 'geofence');
  } catch {
    // 通信できないときは保存しない。次の出入りか、アプリを開いたときの判定で直る
  }
});
