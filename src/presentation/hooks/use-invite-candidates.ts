import { useMemo } from 'react';

import { buildInviteCandidates } from '@/domain/services/group-invitation';
import { useMyFriends } from '@/presentation/queries/friends';
import {
  useFriendOfFriendCandidates,
  usePendingInvitations,
} from '@/presentation/queries/group-invitations';
import { useGroupMembers } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * グループに招待できる人の一覧。友達・友達の友達の候補・送っている招待・メンバーを取得し、
 * domain の buildInviteCandidates で組み立てる
 */
export function useInviteCandidates(groupId: string) {
  const myUserId = useAuthStore((s) => s.userId) ?? null;
  const friends = useMyFriends();
  const friendOfFriends = useFriendOfFriendCandidates(groupId);
  const pending = usePendingInvitations(groupId);
  const members = useGroupMembers(groupId);

  const queries = [friends, friendOfFriends, pending, members];

  const candidates = useMemo(() => {
    if (!myUserId || !friends.data || !friendOfFriends.data || !pending.data || !members.data) {
      return undefined;
    }
    return buildInviteCandidates({
      myUserId,
      myFriends: friends.data,
      friendOfFriendCandidates: friendOfFriends.data,
      memberIds: members.data.map((member) => member.userId),
      pendingInvitations: pending.data,
    });
  }, [myUserId, friends.data, friendOfFriends.data, pending.data, members.data]);

  return {
    /** 招待できる人。読み込み中・読み込めなかったときは undefined */
    candidates,
    /**
     * 送っている招待。候補の一覧とは別に出す
     * （相手が候補から外れても、招待は残って承認できるので、取り消せるようにする）
     */
    pendingInvitations: pending.data,
    /** 共通の友達の名前を出すための、メンバーの一覧 */
    members: members.data,
    myUserId,
    isError: queries.some((query) => query.isError),
    refetch: () => Promise.all(queries.map((query) => query.refetch())),
  };
}
