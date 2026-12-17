import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { confirmAction } from '@/presentation/components/confirm-dialog';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useRemoveGroupMember, useTransferGroupOwnership } from '@/presentation/queries/groups';

type GroupMemberListProps = {
  groupId: string;
  /** 参加が古い順 */
  members: GroupMember[];
  myUserId: string | null;
  /** 自分がオーナーか。オーナーだけに、ほかのメンバーへの操作を出す（DB でもオーナー以外は拒否される） */
  isOwner: boolean;
};

/** グループのメンバー一覧（#28）。オーナーはメンバーの削除と、オーナーの譲渡ができる */
export function GroupMemberList({ groupId, members, myUserId, isOwner }: GroupMemberListProps) {
  const remove = useRemoveGroupMember(groupId);
  const transfer = useTransferGroupOwnership(groupId);
  const [message, setMessage] = useState<string | null>(null);

  const busy = remove.isPending || transfer.isPending;

  const handleTransfer = (member: GroupMember) => {
    if (busy) return;
    confirmAction({
      title: `${member.displayName}をオーナーにしますか？`,
      message: 'あなたはメンバーになり、グループ名の変更やメンバーの削除ができなくなります。',
      confirmLabel: 'オーナーにする',
      onConfirm: () => {
        setMessage(null);
        transfer.mutate(member.userId, {
          onError: () =>
            setMessage('オーナーを譲れませんでした。通信状況を確認して、もう一度お試しください。'),
        });
      },
    });
  };

  const handleRemove = (member: GroupMember) => {
    if (busy) return;
    confirmAction({
      title: `${member.displayName}をグループから削除しますか？`,
      message: '削除した人は、メンバーの誰でもあとからもう一度招待できます。',
      confirmLabel: '削除する',
      destructive: true,
      onConfirm: () => {
        setMessage(null);
        remove.mutate(member.userId, {
          onError: () =>
            setMessage(
              'メンバーを削除できませんでした。通信状況を確認して、もう一度お試しください。',
            ),
        });
      },
    });
  };

  return (
    <View style={styles.card}>
      {message && <FormErrorText message={message} />}
      {members.map((member) => {
        const isMe = member.userId === myUserId;
        return (
          <View key={member.userId} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: '/users/[userId]', params: { userId: member.userId } })
              }
              style={({ pressed }) => [styles.personTap, pressed && styles.pressed]}
            >
              <View style={styles.avatarCircle}>
                <AvatarPixelCanvas config={member.avatarConfig} size={20} />
              </View>
              <View style={styles.person}>
                <Text numberOfLines={1} style={styles.nameText}>
                  {member.displayName}
                  {isMe ? '（あなた）' : ''}
                </Text>
                {member.role === 'owner' && <Text style={styles.ownerLabel}>オーナー</Text>}
              </View>
            </Pressable>

            {isOwner && !isMe && (
              <View style={styles.actions}>
                <RowButton
                  label="オーナーに"
                  accessibilityLabel={`${member.displayName}をオーナーにする`}
                  disabled={busy}
                  onPress={() => handleTransfer(member)}
                />
                <RowButton
                  label="削除"
                  accessibilityLabel={`${member.displayName}をグループから削除する`}
                  destructive
                  disabled={busy}
                  onPress={() => handleRemove(member)}
                />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

function RowButton({
  label,
  accessibilityLabel,
  destructive = false,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  destructive?: boolean;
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
        destructive && styles.destructiveButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.rowButtonText, destructive && styles.destructiveText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  personTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    fontSize: 15,
    fontWeight: '500',
    color: PROFILE_UI_COLORS.text,
  },
  ownerLabel: {
    fontSize: 11,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  rowButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  destructiveButton: {
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
  },
  destructiveText: {
    color: PROFILE_UI_COLORS.error,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
