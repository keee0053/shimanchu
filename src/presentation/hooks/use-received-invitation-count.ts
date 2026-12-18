import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useReceivedInvitations } from '@/presentation/queries/group-invitations';

/**
 * 届いている招待の件数（#212）。招待はプッシュ通知がないので、画面に来るたびに読み直す。
 * 開いた直後は最初の読み込みの途中なので、それを取り消して読み直さないよう cancelRefetch: false にする
 */
export function useReceivedInvitationCount(): number {
  const invitations = useReceivedInvitations();
  const refetch = invitations.refetch;
  useFocusEffect(
    useCallback(() => {
      void refetch({ cancelRefetch: false });
    }, [refetch]),
  );
  return invitations.data?.length ?? 0;
}
