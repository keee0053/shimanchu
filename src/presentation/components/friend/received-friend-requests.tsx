import { StyleSheet, View } from 'react-native';

import type { ReceivedFriendRequest } from '@/domain/entities/friend';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { ThemedText } from '@/presentation/components/themed-text';
import {
  FRIEND_ERROR_MESSAGE,
  FRIEND_REQUEST_FAILURE_MESSAGES,
} from '@/presentation/constants/friend';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useListActionFailure } from '@/presentation/hooks/use-list-action-failure';
import {
  useAcceptFriendRequest,
  useReceivedFriendRequests,
  useRejectFriendRequest,
} from '@/presentation/queries/friends';

/** 届いている友達申請。承認すると友達になり、拒否しても相手には伝わらない。申請がなければ何も出さない */
export function ReceivedFriendRequests() {
  const requests = useReceivedFriendRequests();
  const accept = useAcceptFriendRequest();
  const reject = useRejectFriendRequest();
  const [failure, setFailure] = useListActionFailure(requests.dataUpdatedAt);
  const busy = accept.isPending || reject.isPending;

  const handleAccept = (request: ReceivedFriendRequest) => {
    setFailure(null);
    accept.mutate(
      { id: request.id, requesterId: request.requesterId },
      {
        onSuccess: (result) => {
          if (!result.ok) setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
        },
        onError: () => setFailure(FRIEND_ERROR_MESSAGE),
      },
    );
  };

  const handleReject = (request: ReceivedFriendRequest) => {
    setFailure(null);
    reject.mutate(request.id, {
      onSuccess: (result) => {
        if (!result.ok) setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
      },
      onError: () => setFailure(FRIEND_ERROR_MESSAGE),
    });
  };

  if (requests.isError) {
    return (
      <View style={styles.section}>
        <ThemedText style={styles.sectionTitle}>届いた申請</ThemedText>
        <FormErrorText message="届いた申請を読み込めませんでした。引っ張って更新してください。" />
      </View>
    );
  }
  if (!requests.data || requests.data.length === 0) {
    return failure ? <FormErrorText message={failure} /> : null;
  }

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>届いた申請（{requests.data.length}件）</ThemedText>
      {failure && <FormErrorText message={failure} />}
      {requests.data.map((request) => (
        <PersonRow
          key={request.id}
          displayName={request.displayName}
          avatarConfig={request.avatarConfig}
          subtitle={`@${request.publicId}`}
        >
          <RowActionButton
            label="承認"
            accessibilityLabel={`${request.displayName}の友達申請を承認する`}
            primary
            disabled={busy}
            onPress={() => handleAccept(request)}
          />
          <RowActionButton
            label="拒否"
            accessibilityLabel={`${request.displayName}の友達申請を拒否する`}
            disabled={busy}
            onPress={() => handleReject(request)}
          />
        </PersonRow>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.textSecondary,
    paddingHorizontal: Spacing.one,
  },
});
