import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileRepository } from '@/container';
import type { UpdateProfileInput } from '@/domain/entities/profile';

const profileKeys = {
  all: ['profiles'] as const,
  mine: () => ['profiles', 'mine'] as const,
};

export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.mine(),
    queryFn: () => profileRepository.findMine(),
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => profileRepository.saveMine(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.mine() });
    },
  });
}
