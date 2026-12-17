import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import type { GroupInvitationResult, InviteCandidate } from '@/domain/entities/group-invitation';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { FormErrorText } from '@/presentation/components/form/form-field';
import {
  GROUP_INVITATION_ERROR_MESSAGE,
  GROUP_INVITATION_FAILURE_MESSAGES,
} from '@/presentation/constants/group-invitation';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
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
 */
export function InviteCandidates({ groupId }: { groupId: string }) {
  const { candidates, pendingInvitations, members, myUserId, isError, refetch } =
    useInviteCandidates(groupId);
  const send = useSendInvitation(groupId);
  const cancel = useCancelInvitation(groupId);
  const dismiss = useDismissCandidate(groupId);
  const [message, setMessage] = useState<string | null>(null);

  const busy = send.isPending || cancel.isPending || dismiss.isPending;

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
      <View style={styles.card}>
        <Text style={styles.secondaryText}>
          招待できる人を読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.linkText}>もう一度読み込む</Text>
        </Pressable>
      </View>
    );
  }

  if (!candidates || !pendingInvitations) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color={PROFILE_UI_COLORS.accent} style={styles.loader} />
      </View>
    );
  }

  const friends = candidates.filter((candidate) => candidate.isMyFriend);
  const friendsOfFriends = candidates.filter((candidate) => !candidate.isMyFriend);

  const renderRow = (candidate: InviteCandidate) => {
    const invitation = candidate.pendingInvitation;
    return (
      <View key={candidate.userId} style={styles.row}>
        <View style={styles.avatarCircle}>
          <AvatarPixelCanvas config={candidate.avatarConfig} size={18} />
        </View>
        <View style={styles.person}>
          <Text numberOfLines={1} style={styles.nameText}>
            {candidate.displayName}
          </Text>
          {candidate.mutualFriendIds.length > 0 && (
            <Text style={styles.secondaryText} numberOfLines={1}>
              {formatMutualFriends(candidate.mutualFriendIds, members)}
            </Text>
          )}
        </View>
        {invitation ? (
          <Text style={styles.secondaryText}>招待中</Text>
        ) : (
          <RowButton
            label="招待"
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
      </View>
    );
  };

  return (
    <View style={styles.card}>
      {message && <FormErrorText message={message} />}

      {pendingInvitations.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.subHeading}>招待中</Text>
          {pendingInvitations.map((invitation) => {
            const name = invitation.inviteeName || '招待した人';
            const sentByMe = invitation.inviterId === myUserId;
            return (
              <View key={invitation.id} style={styles.row}>
                <View style={styles.person}>
                  <Text numberOfLines={1} style={styles.nameText}>
                    {name}
                  </Text>
                  <Text style={styles.secondaryText}>
                    {sentByMe ? 'あなたが招待' : 'メンバーが招待'}
                  </Text>
                </View>
                {sentByMe && (
                  <RowButton
                    label="取り消す"
                    accessibilityLabel={`${name}への招待を取り消す`}
                    disabled={busy}
                    onPress={() => handleCancel(invitation.id)}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.subHeading}>友達</Text>
        {friends.length === 0 ? (
          <Text style={styles.secondaryText}>招待できる友達はいません。</Text>
        ) : (
          friends.map(renderRow)
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.subHeading}>友達の友達</Text>
        {friendsOfFriends.length === 0 ? (
          <Text style={styles.secondaryText}>候補はいません。</Text>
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

  if (dismissed.isError) {
    return (
      <View style={styles.section}>
        <Text style={styles.secondaryText}>非表示にした候補を読み込めませんでした。</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void dismissed.refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.linkText}>もう一度読み込む</Text>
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
        <Text style={styles.linkText}>
          非表示にした候補（{dismissed.data.length}人）{open ? '▲' : '▼'}
        </Text>
      </Pressable>
      {open &&
        dismissed.data.map((person) => (
          <View key={person.userId} style={styles.row}>
            <View style={styles.avatarCircle}>
              <AvatarPixelCanvas config={person.avatarConfig} size={18} />
            </View>
            <View style={styles.person}>
              <Text numberOfLines={1} style={styles.nameText}>
                {person.displayName}
              </Text>
            </View>
            <RowButton
              label="戻す"
              accessibilityLabel={`${person.displayName}を候補に戻す`}
              disabled={restore.isPending}
              onPress={() => restore.mutate(person.userId, { onError })}
            />
          </View>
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
      <Text style={[styles.rowButtonText, primary && styles.primaryText]}>{label}</Text>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  loader: {
    paddingVertical: 12,
  },
  section: {
    gap: 10,
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  person: {
    flex: 1,
    gap: 2,
  },
  nameText: {
    fontSize: 14,
    fontWeight: '500',
    color: PROFILE_UI_COLORS.text,
  },
  secondaryText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  rowButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.field,
  },
  rowButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  primaryButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  primaryText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
