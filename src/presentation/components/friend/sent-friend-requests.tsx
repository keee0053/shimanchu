import { StyleSheet, View } from 'react-native';

import type { SentFriendRequest } from '@/domain/entities/friend';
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
import { useCancelFriendRequest, useSentFriendRequests } from '@/presentation/queries/friends';

/**
 * 送った友達申請。拒否されたものも「申請中」のまま出す（拒否されたことは伝えない仕様）。
 * 取り消しができる。申請がなければ何も出さない
 */
export function SentFriendRequests() {
  const requests = useSentFriendRequests();
  const cancel = useCancelFriendRequest();
  const [failure, setFailure] = useListActionFailure(requests.dataUpdatedAt);

  const handleCancel = (request: SentFriendRequest) => {
    setFailure(null);
    cancel.mutate(request.id, {
      onSuccess: (result) => {
        if (!result.ok) setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
      },
      onError: () => setFailure(FRIEND_ERROR_MESSAGE),
    });
  };

  if (requests.isError) {
    return (
      <View style={styles.section}>
        <ThemedText style={styles.sectionTitle}>送った申請</ThemedText>
        <FormErrorText message="送った申請を読み込めませんでした。引っ張って更新してください。" />
      </View>
    );
  }
  if (!requests.data || requests.data.length === 0) {
    return failure ? <FormErrorText message={failure} /> : null;
  }

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>送った申請（{requests.data.length}件）</ThemedText>
      {failure && <FormErrorText message={failure} />}
      {requests.data.map((request) => (
        <PersonRow
          key={request.id}
          displayName={request.displayName}
          avatarConfig={request.avatarConfig}
          subtitle={`@${request.publicId}・申請中`}
        >
          <RowActionButton
            label="取り消す"
            accessibilityLabel={`${request.displayName}への友達申請を取り消す`}
            disabled={cancel.isPending}
            onPress={() => handleCancel(request)}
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
