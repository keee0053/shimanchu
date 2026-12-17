import { useQuery } from '@tanstack/react-query';

import { friendRepository } from '@/container';

export const friendKeys = {
  mine: () => ['friends', 'mine'] as const,
};

/** 自分の友達 */
export function useMyFriends() {
  return useQuery({
    queryKey: friendKeys.mine(),
    queryFn: () => friendRepository.findMine(),
  });
}
