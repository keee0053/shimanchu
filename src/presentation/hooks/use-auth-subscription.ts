import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { authRepository, updateMyLocation } from '@/container';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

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
          void updateMyLocation.reset();
        }
        setUserId(userId);
      }),
    [queryClient, setUserId],
  );
}
