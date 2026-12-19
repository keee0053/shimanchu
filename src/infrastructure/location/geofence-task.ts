import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';

import { decideIslandFromGeofence, type GeofenceEvent } from '@/domain/services/island';
import { findCurrentUserId } from '@/infrastructure/supabase/current-user';
import {
  saveMyIslandIfUnchanged,
  supabasePresenceRepository,
} from '@/infrastructure/supabase/presence-repository';

import { GEOFENCE_TASK_NAME } from './constants';
import { isGeofencePaused, parseRegionIdentifier } from './expo-geofence-repository';

type GeofenceTaskData = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

/** 誰の見張りの知らせか（見張りに付けたユーザー ID）を添えた、ジオフェンスの知らせ */
type OwnedGeofenceEvent = GeofenceEvent & { userId: string };

/**
 * 読んだあとに島が変わっていて保存できなかったときに、読み直して決め直す回数。
 * ほかの端末の判定などと重なったときのため。アプリを開いたときは、読み直す前にアプリの判定に任せる
 */
const MAX_RETRIES = 2;

function toEvent(data: GeofenceTaskData): OwnedGeofenceEvent | null {
  const region = parseRegionIdentifier(data.region.identifier);
  if (!region) return null;
  const type =
    data.eventType === Location.GeofencingEventType.Enter
      ? 'enter'
      : data.eventType === Location.GeofencingEventType.Exit
        ? 'exit'
        : null;
  return type ? { type, place: region.place, userId: region.userId } : null;
}

/**
 * アプリの判定に任せて、ここでは保存しないときか。
 * - アプリを開いている間は、アプリの判定（出るときに余裕を持たせている）に任せる。
 *   両方で保存すると、範囲の境目で食い違ったときにあとから届いた方で島が変わってしまう
 * - 見張りを止めている間（パスワードの再設定中など）も保存しない（新しいパスワードを決める前に、島が友達に見えないように #141）
 */
function shouldLeaveToApp(): boolean {
  return AppState.currentState === 'active' || isGeofencePaused();
}

async function handleEvent(event: OwnedGeofenceEvent, retries = MAX_RETRIES): Promise<void> {
  if (shouldLeaveToApp()) return;
  // ログイン中の人の見張りの知らせだけ反映する。止められずに残った前の人の見張り（同じ端末で別のアカウントに
  // 切り替えたときなど）の出入りを、今の人の島や移動履歴にしない
  const userId = await findCurrentUserId();
  if (!userId || userId !== event.userId) return;
  // 出たときは、今の島がその場所のときだけ外出中にする（範囲が重なっているときのため）
  const current = await supabasePresenceRepository.findMyPresence();
  const island = decideIslandFromGeofence(event, current?.islandType ?? null);
  if (!island) return;
  // 読んでいる間にアプリを開いた・見張りを止めたら、保存しない
  if (shouldLeaveToApp()) return;
  // 読んだあとに島が変わっていたら（アプリの判定・ほかの端末）、古い島をもとに上書きしないよう読み直す
  const saved = await saveMyIslandIfUnchanged(
    userId,
    island,
    'geofence',
    current?.updatedAt ?? null,
  );
  if (!saved && retries > 0) await handleEvent(event, retries - 1);
}

// 知らせを届いた順に1つずつ処理する。重ねて処理すると、家から出た知らせが、
// そのあとに届いた学校に入った知らせの結果を外出中で上書きすることがある
let eventQueue: Promise<void> = Promise.resolve();

/**
 * 家・学校の出入りを受け取るタスク（#71）。
 * アプリが閉じていても OS が呼ぶので、画面（コンポーネント）がなくても動くようにファイルのいちばん外側で定義する。
 * 座標は受け取っても送らない。保存するのは島の種類と更新元（geofence）だけ。座標はログにも出さない
 */
TaskManager.defineTask<GeofenceTaskData>(GEOFENCE_TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  const event = toEvent(data);
  if (!event) return;
  const run = eventQueue.then(() => handleEvent(event));
  // 通信できないときは保存しない。次の出入りか、アプリを開いたときの判定で直る
  eventQueue = run.catch(() => undefined);
  await eventQueue;
});
