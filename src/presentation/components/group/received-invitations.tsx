import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { ReceivedGroupInvitation } from '@/domain/entities/group-invitation';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import {
  GROUP_INVITATION_ERROR_MESSAGE,
  GROUP_INVITATION_FAILURE_MESSAGES,
} from '@/presentation/constants/group-invitation';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import {
  useAcceptInvitation,
  useDeclineInvitation,
  useReceivedInvitations,
} from '@/presentation/queries/group-invitations';

/**
 * 届いている招待（グループ追加の「届いている招待」タブ）。
 * 承認するとグループに参加して、そのグループの島をホームで開く。辞退もできる
 */
export function ReceivedInvitations() {
  const invitations = useReceivedInvitations();
  const accept = useAcceptInvitation();
  const decline = useDeclineInvitation();
  const { ready, openGroup } = useCurrentGroup();
  // 操作できなかったときのメッセージ。招待が取り消されていたときは一覧からカードが消えるので、カードの外（一覧の上）に出す
  const [failure, setFailure] = useState<string | null>(null);
  // 最後に開いたグループを読み込み終わるまでは参加しない（参加したグループを開いても、あとから読み込んだ値で上書きされるため）
  const busy = !ready || accept.isPending || decline.isPending;

  const handleAccept = (invitation: ReceivedGroupInvitation) => {
    if (busy) return;
    setFailure(null);
    accept.mutate(invitation, {
      onSuccess: (result) => {
        if (!result.ok) {
          setFailure(GROUP_INVITATION_FAILURE_MESSAGES[result.reason]);
          return;
        }
        // 参加したグループの島をホームで開く
        openGroup(invitation.groupId);
        router.back();
      },
      onError: () => setFailure(GROUP_INVITATION_ERROR_MESSAGE),
    });
  };

  const handleDecline = (invitation: ReceivedGroupInvitation) => {
    if (busy) return;
    setFailure(null);
    decline.mutate(invitation.id, {
      onSuccess: (result) => {
        if (!result.ok) {
          setFailure(GROUP_INVITATION_FAILURE_MESSAGES[result.reason]);
        }
      },
      onError: () => setFailure(GROUP_INVITATION_ERROR_MESSAGE),
    });
  };

  if (invitations.isError) {
    return (
      <View style={styles.message}>
        <ThemedText themeColor="textSecondary">
          招待を読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void invitations.refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (invitations.isPending) {
    return <ActivityIndicator style={styles.message} />;
  }

  if (invitations.data.length === 0) {
    return (
      <View style={styles.message}>
        {failure && <FormErrorText message={failure} />}
        <ThemedText themeColor="textSecondary">
          届いている招待はありません。グループのメンバーに招待してもらうと、ここに出ます。
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {failure && <FormErrorText message={failure} />}
      {invitations.data.map((invitation) => {
        const isAccepting = accept.isPending && accept.variables?.id === invitation.id;
        const isDeclining = decline.isPending && decline.variables === invitation.id;
        return (
          <ThemedView key={invitation.id} type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {invitation.groupName}
            </ThemedText>
            {invitation.inviterName !== '' && (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {invitation.inviterName}さんからの招待
              </ThemedText>
            )}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${invitation.groupName}に参加する`}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => handleAccept(invitation)}
                style={({ pressed }) => [
                  styles.button,
                  styles.acceptButton,
                  busy && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText style={styles.acceptText}>
                  {isAccepting ? '参加中...' : '参加する'}
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${invitation.groupName}の招待を辞退する`}
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => handleDecline(invitation)}
                style={({ pressed }) => [
                  styles.button,
                  busy && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText>{isDeclining ? '辞退中...' : '辞退する'}</ThemedText>
              </Pressable>
            </View>
          </ThemedView>
        );
      })}
    </View>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  message: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  list: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two + 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  acceptButton: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  acceptText: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
