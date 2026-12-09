import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { authRepository, placeRepository, updateMyLocation } from '@/container';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { useLastOpenedGroupStore } from '@/presentation/stores/last-opened-group-store';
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
          if (previous) {
            useLastOpenedGroupStore.getState().clearUser(previous);
            void placeRepository.clearRegisteredPlaces(previous).catch(() => undefined);
          }
          void updateMyLocation.reset();
        }
        setUserId(userId);
      }),
    [queryClient, setUserId],
  );
}
