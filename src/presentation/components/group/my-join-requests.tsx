import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { MyGroupJoinRequest } from '@/domain/entities/group-join-request';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { RowActionButton } from '@/presentation/components/friend/person-row';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import {
  useCancelJoinRequest,
  useMyJoinRequests,
} from '@/presentation/queries/group-join-requests';

/** 自分が送っている参加申請の一覧（#186）。承認・却下される前なら取り消せる */
export function MyJoinRequests() {
  const requests = useMyJoinRequests();
  const cancel = useCancelJoinRequest();
  const [message, setMessage] = useState<string | null>(null);

  const handleCancel = (request: MyGroupJoinRequest) => {
    setMessage(null);
    cancel.mutate(request.id, {
      onSuccess: (result) => {
        if (result.ok) return;
        // もうない申請は、承認・却下が済んだもの。一覧は読み直されて消えるので、理由を伝える
        setMessage(
          result.reason === 'join_request_not_found'
            ? `「${request.groupName}」への申請は、もう承認または却下されていました。承認されていれば、島の一覧に出ます。`
            : '取り消せませんでした。もう一度お試しください。',
        );
      },
      onError: () =>
        setMessage('取り消せませんでした。通信状況を確認して、もう一度お試しください。'),
    });
  };

  if (requests.isError && !requests.data) {
    return (
      <View style={styles.list}>
        <FormErrorText message="申請中の一覧を読み込めませんでした。通信状況を確認して、もう一度お試しください。" />
        <Pressable
          accessibilityRole="button"
          onPress={() => void requests.refetch()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <ThemedText style={styles.retryText}>もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (!requests.data) {
    return <ActivityIndicator color={PROFILE_UI_COLORS.accent} />;
  }

  if (requests.data.length === 0) {
    return <ThemedText style={styles.emptyText}>申請中の島はありません。</ThemedText>;
  }

  return (
    <View style={styles.list}>
      {requests.data.map((request) => (
        <View key={request.id} style={styles.row}>
          <ThemedText numberOfLines={1} style={styles.groupName}>
            {request.groupName}
          </ThemedText>
          <RowActionButton
            label="取り消す"
            accessibilityLabel={`${request.groupName}への参加申請を取り消す`}
            onPress={() => handleCancel(request)}
            disabled={cancel.isPending}
          />
        </View>
      ))}
      {message && <FormErrorText message={message} />}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  groupName: {
    flex: 1,
    fontSize: 15,
    color: PROFILE_UI_COLORS.text,
  },
  emptyText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  pressed: {
    opacity: 0.75,
  },
});
