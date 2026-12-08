import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import type { GroupInvitationResult, InviteCandidate } from '@/domain/entities/group-invitation';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import {
  GROUP_INVITATION_ERROR_MESSAGE,
  GROUP_INVITATION_FAILURE_MESSAGES,
} from '@/presentation/constants/group-invitation';
import { Spacing } from '@/presentation/constants/theme';
import { useInviteCandidates } from '@/presentation/hooks/use-invite-candidates';
import {
  useCancelInvitation,
  useDismissCandidate,
  useDismissedCandidates,
  useRestoreCandidate,
  useSendInvitation,
} from '@/presentation/queries/group-invitations';

/**
 * グループへの招待（グループ管理の中に置く。#27）。
 * 自分の友達と、グループの「友達の友達」の候補に招待を送れる。自分が送った招待は取り消せる。
 * 友達の友達の候補は非表示にでき、非表示はグループのメンバー全員に効く（取り消せる）
 */
export function InviteCandidates({ groupId }: { groupId: string }) {
  const { candidates, pendingInvitations, members, myUserId, isError, refetch } =
    useInviteCandidates(groupId);
  const send = useSendInvitation(groupId);
  const cancel = useCancelInvitation(groupId);
  const dismiss = useDismissCandidate(groupId);
  const [message, setMessage] = useState<string | null>(null);

  const busy = send.isPending || cancel.isPending || dismiss.isPending;

  // 操作の結果を一覧の上に出す（相手の状態が変わって一覧から消えることがあるので、行の中には出さない）
  const handleResult = (result: GroupInvitationResult) => {
    if (!result.ok) setMessage(GROUP_INVITATION_FAILURE_MESSAGES[result.reason]);
  };
  const handleError = () => setMessage(GROUP_INVITATION_ERROR_MESSAGE);

  const handleSend = (candidate: InviteCandidate) => {
    if (busy) return;
    setMessage(null);
    send.mutate(candidate.userId, { onSuccess: handleResult, onError: handleError });
  };

  const handleCancel = (invitationId: string) => {
    if (busy) return;
    setMessage(null);
    cancel.mutate(invitationId, { onSuccess: handleResult, onError: handleError });
  };

  const handleDismiss = (candidate: InviteCandidate) => {
    if (busy) return;
    setMessage(null);
    dismiss.mutate(candidate.userId, { onError: handleError });
  };

  if (isError) {
    return (
      <View style={styles.message}>
        <ThemedText themeColor="textSecondary">
          招待できる人を読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (!candidates || !pendingInvitations) {
    return <ActivityIndicator style={styles.message} />;
  }

  const friends = candidates.filter((candidate) => candidate.isMyFriend);
  const friendsOfFriends = candidates.filter((candidate) => !candidate.isMyFriend);

  const renderRow = (candidate: InviteCandidate) => {
    const invitation = candidate.pendingInvitation;
    return (
      <ThemedView key={candidate.userId} type="backgroundElement" style={styles.row}>
        <View style={styles.avatar}>
          <AvatarPixelCanvas config={candidate.avatarConfig} size={16} />
        </View>
        <View style={styles.person}>
          <ThemedText numberOfLines={1}>{candidate.displayName}</ThemedText>
          {candidate.mutualFriendIds.length > 0 && (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {formatMutualFriends(candidate.mutualFriendIds, members)}
            </ThemedText>
          )}
        </View>
        {/* 取り消しは「招待中」の欄でまとめて行う */}
        {invitation ? (
          <ThemedText type="small" themeColor="textSecondary">
            招待中
          </ThemedText>
        ) : (
          <RowButton
            label="招待する"
            accessibilityLabel={`${candidate.displayName}を招待する`}
            primary
            disabled={busy}
            onPress={() => handleSend(candidate)}
          />
        )}
        {!candidate.isMyFriend && !invitation && (
          <RowButton
            label="非表示"
            accessibilityLabel={`${candidate.displayName}を候補から非表示にする`}
            disabled={busy}
            onPress={() => handleDismiss(candidate)}
          />
        )}
      </ThemedView>
    );
  };

  return (
    <View style={styles.container}>
      {message && <FormErrorText message={message} />}

      {pendingInvitations.length > 0 && (
        <View style={styles.section}>
          <ThemedText type="smallBold">招待中</ThemedText>
          {pendingInvitations.map((invitation) => {
            const name = invitation.inviteeName || '招待した人';
            const sentByMe = invitation.inviterId === myUserId;
            return (
              <ThemedView key={invitation.id} type="backgroundElement" style={styles.row}>
                <View style={styles.person}>
                  <ThemedText numberOfLines={1}>{name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {sentByMe ? 'あなたが招待' : 'メンバーが招待'}
                  </ThemedText>
                </View>
                {/* 取り消せるのは、自分が送った招待だけ（DB の cancel_group_invitation と同じ） */}
                {sentByMe && (
                  <RowButton
                    label="取り消す"
                    accessibilityLabel={`${name}への招待を取り消す`}
                    disabled={busy}
                    onPress={() => handleCancel(invitation.id)}
                  />
                )}
              </ThemedView>
            );
          })}
        </View>
      )}

      <View style={styles.section}>
        <ThemedText type="smallBold">友達</ThemedText>
        {friends.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            招待できる友達はいません。
          </ThemedText>
        ) : (
          friends.map(renderRow)
        )}
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">友達の友達</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          メンバーの友達です。非表示にすると、グループのメンバー全員の候補から消えます。
        </ThemedText>
        {friendsOfFriends.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            候補はいません。
          </ThemedText>
        ) : (
          friendsOfFriends.map(renderRow)
        )}
      </View>

      <DismissedCandidates groupId={groupId} onError={handleError} />
    </View>
  );
}

/** 非表示にした「友達の友達」の候補。たたんでおき、開くと戻せる */
function DismissedCandidates({ groupId, onError }: { groupId: string; onError: () => void }) {
  const dismissed = useDismissedCandidates(groupId);
  const restore = useRestoreCandidate(groupId);
  const [open, setOpen] = useState(false);

  // 読み込めなかったときは、非表示にした候補がないのと区別して、戻せる候補があるかもしれないことを知らせる
  if (dismissed.isError) {
    return (
      <View style={styles.section}>
        <ThemedText type="small" themeColor="textSecondary">
          非表示にした候補を読み込めませんでした。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void dismissed.refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (!dismissed.data || dismissed.data.length === 0) return null;

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <ThemedText type="linkPrimary">
          非表示にした候補（{dismissed.data.length}人）{open ? '▲' : '▼'}
        </ThemedText>
      </Pressable>
      {open &&
        dismissed.data.map((person) => (
          <ThemedView key={person.userId} type="backgroundElement" style={styles.row}>
            <View style={styles.avatar}>
              <AvatarPixelCanvas config={person.avatarConfig} size={16} />
            </View>
            <View style={styles.person}>
              <ThemedText numberOfLines={1}>{person.displayName}</ThemedText>
            </View>
            <RowButton
              label="戻す"
              accessibilityLabel={`${person.displayName}を候補に戻す`}
              disabled={restore.isPending}
              onPress={() => restore.mutate(person.userId, { onError })}
            />
          </ThemedView>
        ))}
    </View>
  );
}

function RowButton({
  label,
  accessibilityLabel,
  primary = false,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  primary?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.rowButton,
        primary && styles.primaryButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <ThemedText type="small" style={primary && styles.primaryText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** 共通の友達の名前（「あおい・けんたの友達」。3人以上は「ほか N 人」にまとめる） */
function formatMutualFriends(userIds: string[], members: GroupMember[] | undefined) {
  const names = userIds
    .map((id) => members?.find((member) => member.userId === id)?.displayName)
    .filter((name): name is string => name !== undefined);
  if (names.length === 0) return 'メンバーの友達';
  const shown = names.slice(0, 2).join('・');
  return names.length > 2 ? `${shown}ほか${names.length - 2}人の友達` : `${shown}の友達`;
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  message: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  section: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  avatar: {
    height: 30,
    overflow: 'hidden',
  },
  person: {
    flex: 1,
  },
  rowButton: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  primaryButton: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  primaryText: {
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
