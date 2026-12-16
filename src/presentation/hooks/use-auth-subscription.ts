import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { authRepository, updateMyLocation } from '@/container';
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
      authRepository.onAuthStateChange((userId) => {
        const previous = useAuthStore.getState().userId;
        if (previous !== undefined && previous !== userId) {
          queryClient.clear();
          usePresenceEvaluationStore.getState().clearLatestEvaluation();
          useRegistrationDraftStore.getState().clearDraft();
          // 登録場所と最後に開いたグループはユーザーごとに分けて保存しているので、次の人には見えない。
          // ここで消すと、通信できないままセッションが切れたときなど、本人が望まないログアウトでも
          // 端末にしかない座標が消えてしまうため、消すのは本人の操作（ログアウト・アカウント削除）のときだけにする
          void updateMyLocation.reset();
        }
        // パスワードの再設定の途中でセッションが切れたら、再設定をやめる（次にログインしたときに新しいパスワードの画面を出さない）。
        // 再設定の確認コードでログインしたとき（null → ユーザー）は、再設定中のままにする
        if (userId === null) usePasswordRecoveryStore.getState().endRecovery();
        setUserId(userId);
      }),
    [queryClient, setUserId],
  );
}
