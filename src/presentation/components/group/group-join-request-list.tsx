import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  GroupJoinRequest,
  GroupJoinRequestResult,
} from '@/domain/entities/group-join-request';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import {
  useApproveJoinRequest,
  useRejectJoinRequest,
} from '@/presentation/queries/group-join-requests';

type GroupJoinRequestListProps = {
  groupId: string;
  requests: GroupJoinRequest[];
};

const FAILURE_MESSAGE = {
  join_request_not_found:
    'この申請はもうありません（ほかのメンバーが承認・却下した可能性があります）。',
  not_group_member: 'このグループのメンバーではなくなったため、申請を扱えません。',
  account_deletion_requested: 'アカウントの削除を申し込んでいるため、申請を扱えません。',
} as const;

const NETWORK_ERROR_MESSAGE = '通信状況を確認して、もう一度お試しください。';

/** グループに届いている参加申請の一覧（#186）。メンバーなら誰でも承認・却下できる */
export function GroupJoinRequestList({ groupId, requests }: GroupJoinRequestListProps) {
  const approve = useApproveJoinRequest(groupId);
  const reject = useRejectJoinRequest(groupId);
  const [message, setMessage] = useState<string | null>(null);
  const busy = approve.isPending || reject.isPending;

  const handleResult = (result: GroupJoinRequestResult) => {
    if (!result.ok) setMessage(FAILURE_MESSAGE[result.reason]);
  };

  const handleApprove = (request: GroupJoinRequest) => {
    setMessage(null);
    approve.mutate(request.id, {
      onSuccess: handleResult,
      onError: () => setMessage(`承認できませんでした。${NETWORK_ERROR_MESSAGE}`),
    });
  };

  const handleReject = (request: GroupJoinRequest) => {
    setMessage(null);
    reject.mutate(request.id, {
      onSuccess: handleResult,
      onError: () => setMessage(`却下できませんでした。${NETWORK_ERROR_MESSAGE}`),
    });
  };

  return (
    <View style={styles.card}>
      {requests.map((request, index) => (
        <View key={request.id}>
          {index > 0 && <View style={styles.divider} />}
          <PersonRow
            displayName={request.displayName}
            avatarConfig={request.avatarConfig}
            subtitle={`@${request.publicId}`}
          >
            <RowActionButton
              label="却下"
              accessibilityLabel={`${request.displayName}の参加申請を却下`}
              onPress={() => handleReject(request)}
              disabled={busy}
            />
            <RowActionButton
              label="承認"
              accessibilityLabel={`${request.displayName}の参加申請を承認`}
              onPress={() => handleApprove(request)}
              primary
              disabled={busy}
            />
          </PersonRow>
        </View>
      ))}
      {message && <FormErrorText message={message} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    padding: 12,
    gap: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: PROFILE_UI_COLORS.border,
    marginVertical: 6,
  },
});
