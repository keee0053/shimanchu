import {
  type QueryClient,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { UpdateMyLocationResult } from '@/application/update-my-location';

import {
  locationRepository,
  placeRepository,
  removeRegisteredPlace,
  saveRegisteredPlace,
} from '@/container';
import type {
  Coordinates,
  PlaceIslandType,
  RegisteredPlace,
  RegisteredPlaces,
} from '@/domain/entities/island';
import { captureSignedInUser, useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

import { presenceKeys } from './presence';

const placeKeys = {
  all: ['places'] as const,
  mine: (userId: string) => ['places', userId] as const,
};

/**
 * 端末に保存されている、ログイン中のユーザーの家・学校の登録場所を取得する。ログインしていないときは取得しない
 */
export function useRegisteredPlaces() {
  const userId = useAuthStore((s) => s.userId);
  return useQuery<RegisteredPlaces>({
    queryKey: placeKeys.mine(userId ?? ''),
    queryFn: userId ? () => placeRepository.getRegisteredPlaces(userId) : skipToken,
  });
}

/**
 * 登録場所の保存・削除を始める。操作の始めに1回だけ呼ぶ。
 * - 受け付けた時点のユーザーを決め、その人の場所に保存・削除する（#110）
 * - 登録場所のキャッシュと島の判定の両方の反映で、同じ「ログイン中の人が替わっていないか」の確認を使う。
 *   替わっていたら、どちらも反映しない（#94）
 */
function startPlacesChange(
  queryClient: QueryClient,
  onPlacesCommitted?: (places: RegisteredPlaces) => void,
) {
  const { userId, isSameUser } = captureSignedInUser('場所の登録');
  return {
    userId,
    onPlacesUpdated: (places: RegisteredPlaces) => {
      if (isSameUser()) queryClient.setQueryData(placeKeys.mine(userId), places);
      onPlacesCommitted?.(places);
    },
    applyEvaluation: (evaluation: UpdateMyLocationResult | null) => {
      if (!evaluation || !isSameUser()) return;
      usePresenceEvaluationStore.getState().setLatestEvaluation(evaluation);
      if (evaluation.presence) {
        queryClient.setQueryData(presenceKeys.mine(), evaluation.presence);
      }
    },
  };
}

/**
 * 家または学校の場所を端末に保存し、現在の島を再判定する
 */
export function useSaveRegisteredPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      type: PlaceIslandType;
      place: RegisteredPlace;
      coords?: Coordinates;
      onPlacesCommitted?: (places: RegisteredPlaces) => void;
    }) => {
      const change = startPlacesChange(queryClient, input.onPlacesCommitted);
      const result = await saveRegisteredPlace({
        userId: change.userId,
        type: input.type,
        place: input.place,
        coords: input.coords,
        onPlacesUpdated: change.onPlacesUpdated,
      });
      change.applyEvaluation(result.evaluation);
      return result;
    },
  });
}

/**
 * 家または学校の登録を端末から削除し、現在の島を再判定する
 */
export function useRemoveRegisteredPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      type: PlaceIslandType;
      onPlacesCommitted?: (places: RegisteredPlaces) => void;
    }) => {
      const change = startPlacesChange(queryClient, input.onPlacesCommitted);
      const result = await removeRegisteredPlace({
        userId: change.userId,
        type: input.type,
        onPlacesUpdated: change.onPlacesUpdated,
      });
      change.applyEvaluation(result.evaluation);
      return result;
    },
  });
}

/**
 * 場所の登録用に高精度（Accuracy.High）で現在地を取得するミューテーション
 */
export function useCurrentPositionForRegistration() {
  return useMutation<Coordinates | null>({
    mutationFn: () =>
      locationRepository.getCurrentPosition({
        highAccuracy: true,
        requestPermission: true,
      }),
  });
}
