import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type {
  GroupJoinRequest,
  GroupJoinRequestResult,
} from '@/domain/entities/group-join-request';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PersonRow, RowActionButton } from '@/presentation/components/friend/person-row';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import {
  useApproveJoinRequest,
  usePendingJoinRequests,
  useRejectJoinRequest,
} from '@/presentation/queries/group-join-requests';

const FAILURE_MESSAGE = {
  join_request_not_found:
    'この申請はもうありません（ほかのメンバーが承認・却下した可能性があります）。',
  not_group_member: 'このグループのメンバーではなくなったため、申請を扱えません。',
  account_deletion_requested: 'アカウントの削除を申し込んでいるため、申請を扱えません。',
} as const;

const NETWORK_ERROR_MESSAGE = '通信状況を確認して、もう一度お試しください。';

/**
 * グループ管理の「参加申請」の欄（#186）。メンバーなら誰でも承認・却下できる。
 * 申請がないときは欄を出さない。ただし最後の1件を扱ったあとのメッセージは、一覧が空になっても残す
 */
export function GroupJoinRequestSection({ groupId }: { groupId: string }) {
  const joinRequests = usePendingJoinRequests(groupId);
  const requests = joinRequests.data ?? [];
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

  // 読み込めなかったときは「申請がない」と区別して、読み直せるようにする
  if (joinRequests.isError && !joinRequests.data) {
    return (
      <View style={styles.section}>
        <Text style={styles.title}>参加申請</Text>
        <FormErrorText message={`参加申請を読み込めませんでした。${NETWORK_ERROR_MESSAGE}`} />
        <Pressable
          accessibilityRole="button"
          onPress={() => void joinRequests.refetch()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>もう一度読み込む</Text>
        </Pressable>
      </View>
    );
  }

  if (requests.length === 0 && !message) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>参加申請</Text>
        <Text style={styles.count}>{requests.length}件</Text>
      </View>
      {requests.length > 0 && (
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
        </View>
      )}
      {message && <FormErrorText message={message} />}
    </View>
  );
}

const styles = StyleSheet.create({
  // 見出しは manage.tsx のほかの欄（section・sectionHeaderRow・sectionTitle・sectionCount）と同じ見た目にする
  section: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  count: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.text,
  },
  card: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    padding: 12,
    gap: 6,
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
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: PROFILE_UI_COLORS.border,
    marginVertical: 6,
  },
});
