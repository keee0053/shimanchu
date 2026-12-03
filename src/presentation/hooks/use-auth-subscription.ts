import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { authRepository } from '@/container';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * ログイン状態の変化を購読し、`useAuthStore` に入れる。ルートのレイアウトで1回だけ呼ぶ。
 * ログアウトしたときや別の人に替わったときは、前の人のデータが残らないようキャッシュを空にする
 */
export function useAuthSubscription() {
  const queryClient = useQueryClient();
  const setUserId = useAuthStore((s) => s.setUserId);

  useEffect(
    () =>
      authRepository.onAuthStateChange((userId) => {
        const previous = useAuthStore.getState().userId;
        if (previous !== undefined && previous !== userId) queryClient.clear();
        setUserId(userId);
      }),
    [queryClient, setUserId],
  );
}
