import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UpdateMyLocationInput } from '@/application/update-my-location';
import { presenceRepository, updateMyLocation } from '@/container';
import type { UserPresence } from '@/domain/entities/island';
import { captureSignedInUser } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

export const presenceKeys = {
  all: ['presence'] as const,
  mine: () => ['presence', 'mine'] as const,
};

/**
 * user_presence テーブルに保存されている自分の現在の島を取得する
 */
export function useMyPresence() {
  return useQuery<UserPresence | null>({
    queryKey: presenceKeys.mine(),
    queryFn: () => presenceRepository.findMyPresence(),
  });
}

/**
 * 現在地を取得して島を判定し、user_presence に保存するミューテーション。
 * 判定を始めた時点のユーザーとして判定・保存する（#110）。ログインしていなければエラーにする
 */
export function useUpdateMyLocation() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (input?: Omit<UpdateMyLocationInput, 'userId'>) => {
      const { userId, isSameUser } = captureSignedInUser('島の判定');
      const result = await updateMyLocation({ ...input, userId });
      // 判定している間にログイン中の人が替わったら、前の人の判定を反映しない
      if (isSameUser()) {
        usePresenceEvaluationStore.getState().setLatestEvaluation(result);
        if (result.presence) {
          client.setQueryData(presenceKeys.mine(), result.presence);
        }
      }
      return result;
    },
  });
}
