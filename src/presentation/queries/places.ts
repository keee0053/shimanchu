import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
import { captureCurrentUser } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

import { presenceKeys } from './presence';

const placeKeys = {
  all: ['places'] as const,
};

/**
 * 端末に保存されている家・学校の登録場所を取得する
 */
export function useRegisteredPlaces() {
  return useQuery<RegisteredPlaces>({
    queryKey: placeKeys.all,
    queryFn: () => placeRepository.getRegisteredPlaces(),
  });
}

/**
 * 家または学校の場所を端末に保存し、現在の島を再判定する
 */
export function useSaveRegisteredPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      type: PlaceIslandType;
      place: RegisteredPlace;
      coords?: Coordinates;
      onPlacesCommitted?: (places: RegisteredPlaces) => void;
    }) => {
      const isSameUser = captureCurrentUser();
      return saveRegisteredPlace({
        type: input.type,
        place: input.place,
        coords: input.coords,
        onPlacesUpdated: (places) => {
          if (isSameUser()) queryClient.setQueryData(placeKeys.all, places);
          input.onPlacesCommitted?.(places);
        },
      });
    },
    onMutate: () => ({ isSameUser: captureCurrentUser() }),
    onSuccess: ({ evaluation }, _input, started) => {
      // 保存している間にログイン中の人が替わったら、前の人の判定を反映しない
      if (evaluation && started?.isSameUser()) {
        usePresenceEvaluationStore.getState().setLatestEvaluation(evaluation);
        if (evaluation.presence) {
          queryClient.setQueryData(presenceKeys.mine(), evaluation.presence);
        }
      }
    },
  });
}

/**
 * 家または学校の登録を端末から削除し、現在の島を再判定する
 */
export function useRemoveRegisteredPlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      type: PlaceIslandType;
      onPlacesCommitted?: (places: RegisteredPlaces) => void;
    }) => {
      const isSameUser = captureCurrentUser();
      return removeRegisteredPlace({
        type: input.type,
        onPlacesUpdated: (places) => {
          if (isSameUser()) queryClient.setQueryData(placeKeys.all, places);
          input.onPlacesCommitted?.(places);
        },
      });
    },
    onMutate: () => ({ isSameUser: captureCurrentUser() }),
    onSuccess: ({ evaluation }, _input, started) => {
      // 削除している間にログイン中の人が替わったら、前の人の判定を反映しない
      if (evaluation && started?.isSameUser()) {
        usePresenceEvaluationStore.getState().setLatestEvaluation(evaluation);
        if (evaluation.presence) {
          queryClient.setQueryData(presenceKeys.mine(), evaluation.presence);
        }
      }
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
