import { router } from 'expo-router';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import type { FriendPerson } from '@/domain/repositories/friend-repository';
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
import { useMyFriends, useRemoveFriend } from '@/presentation/queries/friends';

/** 友達一覧。押すとプロフィールを開く。友達をやめることもできる */
export function FriendList() {
  const friends = useMyFriends();
  const remove = useRemoveFriend();
  const [failure, setFailure] = useListActionFailure(friends.dataUpdatedAt);

  const confirmRemove = (friend: FriendPerson) => {
    Alert.alert(
      `${friend.displayName}と友達をやめますか？`,
      'お互いの友達一覧から消えます。相手には通知されません。また友達になるには、もう一度申請が必要です。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '友達をやめる',
          style: 'destructive',
          onPress: () => {
            setFailure(null);
            remove.mutate(
              { friendId: friend.userId, createdAt: friend.friendedAt },
              {
                onSuccess: (result) => {
                  if (!result.ok) setFailure(FRIEND_REQUEST_FAILURE_MESSAGES[result.reason]);
                },
                onError: () => setFailure(FRIEND_ERROR_MESSAGE),
              },
            );
          },
        },
      ],
      { cancelable: true },
    );
  };

  const sorted = friends.data
    ? [...friends.data].sort((a, b) => a.displayName.localeCompare(b.displayName, 'ja'))
    : [];

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>
        友達{friends.data ? `（${friends.data.length}人）` : ''}
      </ThemedText>
      {failure && <FormErrorText message={failure} />}
      {friends.isError ? (
        <FormErrorText message="友達を読み込めませんでした。引っ張って更新してください。" />
      ) : friends.isPending ? (
        <ActivityIndicator color={PROFILE_UI_COLORS.accent} style={styles.message} />
      ) : sorted.length === 0 ? (
        <View style={styles.emptyCard}>
          <ThemedText style={styles.emptyText}>
            まだ友達がいません。「友達を探す」から公開 ID で探せます。
          </ThemedText>
        </View>
      ) : (
        sorted.map((friend) => (
          <PersonRow
            key={friend.userId}
            displayName={friend.displayName}
            avatarConfig={friend.avatarConfig}
            imagePath={friend.imagePath}
            subtitle={`@${friend.publicId}`}
            onPress={() =>
              router.push({ pathname: '/users/[userId]', params: { userId: friend.userId } })
            }
          >
            <RowActionButton
              label="削除"
              accessibilityLabel={`${friend.displayName}と友達をやめる`}
              destructive
              disabled={remove.isPending}
              onPress={() => confirmRemove(friend)}
            />
          </PersonRow>
        ))
      )}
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
  message: {
    paddingVertical: Spacing.three,
  },
  emptyCard: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 18,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
    color: PROFILE_UI_COLORS.textSecondary,
  },
});
