import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { authRepository, geofenceRepository, updateMyLocation } from '@/container';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePasswordRecoveryStore } from '@/presentation/stores/password-recovery-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

/**
 * ログイン状態の変化を購読し、`useAuthStore` に入れる。ルートのレイアウトで1回だけ呼ぶ。
 * ログアウトしたときや別の人に替わったときは、前の人のデータが残らないよう、キャッシュと島の判定の状態を空にする（#94）
 */
export function useAuthSubscription() {
  const queryClient = useQueryClient();
  const setUserId = useAuthStore((s) => s.setUserId);

  useEffect(
    () =>
      authRepository.onAuthStateChange((userId, { isPasswordRecovery }) => {
        const previous = useAuthStore.getState().userId;
        if (previous !== undefined && previous !== userId) {
          queryClient.clear();
          usePresenceEvaluationStore.getState().clearLatestEvaluation();
          useRegistrationDraftStore.getState().clearDraft();
          // 登録場所と最後に開いたグループはユーザーごとに分けて保存しているので、次の人には見えない。
          // ここで消すと、通信できないままセッションが切れたときなど、本人が望まないログアウトでも
          // 端末にしかない座標が消えてしまうため、消すのは本人の操作（ログアウト・アカウント削除）のときだけにする
          void updateMyLocation.reset();
          // 前の人の家・学校の見張り（ジオフェンス）をやめる。次の人の分は、ログイン後に登録し直す（#71）
          void geofenceRepository.stopMonitoring();
        }
        // 再設定の確認コードでログインしたら、再設定中にする。画面の振り分けがホームや初回設定へ移さないよう、ログイン中の人を入れるより先にする。
        // それ以外でログイン中の人が替わったら（ログアウト・普段のログイン）、再設定をやめる
        const recovery = usePasswordRecoveryStore.getState();
        if (isPasswordRecovery) recovery.startRecovery();
        else if (previous !== userId) recovery.endRecovery();
        setUserId(userId);
      }),
    [queryClient, setUserId],
  );
}
