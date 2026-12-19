import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { locationRepository, PRESENCE_HEARTBEAT_INTERVAL_MS, syncGeofences } from '@/container';
import type { Coordinates } from '@/domain/entities/island';
import { useUpdateMyLocation } from '@/presentation/queries/presence';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePasswordRecoveryStore } from '@/presentation/stores/password-recovery-store';

type PendingLocationRequest = {
  hasPending: boolean;
  coords?: Coordinates;
};

/**
 * フォアグラウンドで位置情報を取得・監視し、user_presence を更新し続けるフック
 * - 起動時・フォアグラウンド復帰時に取得して判定・保存
 * - フォアグラウンド中は 100m 以上移動したときに再判定
 * - 島が変わらなくても 15 分ごとに upsert して updated_at を進める
 * - ログインしている間だけ動かし、ログイン中の人が替わったら始め直す
 *   （判定はその時点でログインしている人として行うので、ログイン状態が分かる前に始めると最初の判定ができない #110）
 * - パスワードの再設定の途中は動かさない（新しいパスワードを決める前に、島が友達に見えないように #141）
 */
export function useForegroundLocationSync() {
  const signedInUserId = useAuthStore((s) => s.userId);
  const isRecovering = usePasswordRecoveryStore((s) => s.isRecovering);
  const userId = isRecovering ? null : signedInUserId;
  const { mutateAsync } = useUpdateMyLocation();
  const mutateRef = useRef(mutateAsync);

  useEffect(() => {
    mutateRef.current = mutateAsync;
  }, [mutateAsync]);

  // ログインしている人の家・学校を、アプリを閉じていても見張るよう登録し直す（#71）。
  // 「常に許可」がなければ何もしない。登録した場所はユーザーごとなので、ログイン中の人が替わるたびに行う。
  // パスワードの再設定の途中は見張りをやめ、終わったら登録し直す（新しいパスワードを決める前に、島が友達に見えないように #141）
  useEffect(() => {
    if (isRecovering) {
      void syncGeofences.stop();
      return;
    }
    if (!userId) return;
    void syncGeofences(userId).catch(() => {
      // 登録できなくても、アプリを開いている間の判定はこれまでどおり動く
    });
  }, [userId, isRecovering]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    // 同期中かどうかなどは、始め直すたびに新しく持つ（前の人の判定が終わるのを待って、次の人の判定が止まらないように）
    let syncing = false;
    let pendingRequest: PendingLocationRequest = { hasPending: false };
    let isActiveSession = false;
    let mounted = true;
    let stopWatching: (() => void) | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let sessionToken = 0;

    const syncLocation = async (coords?: Coordinates) => {
      if (!mounted || !isActiveSession) {
        return;
      }
      if (syncing) {
        // ユースケース側で直列化されるため、同期中に届いた通知は最新の1件だけ残して古い位置を捨てる
        pendingRequest = { hasPending: true, coords };
        return;
      }

      syncing = true;
      try {
        await mutateRef.current({ coords });
      } catch {
        // 権限拒否・通信エラー時もエラー画面にはしない
      } finally {
        syncing = false;
        if (mounted && isActiveSession && pendingRequest.hasPending) {
          const nextCoords = pendingRequest.coords;
          pendingRequest = { hasPending: false };
          void syncLocation(nextCoords);
        }
      }
    };

    const stopForegroundTracking = () => {
      sessionToken += 1;
      isActiveSession = false;
      pendingRequest = { hasPending: false };
      if (stopWatching) {
        stopWatching();
        stopWatching = null;
      }
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };

    const startForegroundTracking = async () => {
      stopForegroundTracking();
      isActiveSession = true;
      const currentToken = sessionToken;

      await syncLocation();
      if (!mounted || currentToken !== sessionToken) {
        return;
      }

      const unsubscribe = await locationRepository.watchForegroundPosition((coords) => {
        void syncLocation(coords);
      });

      if (!mounted || currentToken !== sessionToken) {
        unsubscribe();
        return;
      }
      stopWatching = unsubscribe;

      heartbeatTimer = setInterval(() => {
        void syncLocation();
      }, PRESENCE_HEARTBEAT_INTERVAL_MS);
    };

    if (AppState.currentState === 'active') {
      void startForegroundTracking();
    }

    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void startForegroundTracking();
      } else {
        stopForegroundTracking();
      }
    });

    return () => {
      mounted = false;
      stopForegroundTracking();
      subscription.remove();
    };
  }, [userId]);
}
