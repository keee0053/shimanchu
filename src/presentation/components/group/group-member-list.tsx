import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import type { GroupMember } from '@/domain/entities/group';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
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
    Alert.alert(
      `${member.displayName}をオーナーにしますか？`,
      'あなたはメンバーになり、グループ名の変更やメンバーの削除ができなくなります。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'オーナーにする',
          onPress: () => {
            setMessage(null);
            transfer.mutate(member.userId, {
              onError: () =>
                setMessage(
                  'オーナーを譲れませんでした。通信状況を確認して、もう一度お試しください。',
                ),
            });
          },
        },
      ],
    );
  };

  const handleRemove = (member: GroupMember) => {
    if (busy) return;
    // 誤操作を防ぐため、確認してから削除する（#66）
    Alert.alert(
      `${member.displayName}をグループから削除しますか？`,
      '削除した人は、メンバーの誰でもあとからもう一度招待できます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除する',
          style: 'destructive',
          onPress: () => {
            setMessage(null);
            remove.mutate(member.userId, {
              onError: () =>
                setMessage(
                  'メンバーを削除できませんでした。通信状況を確認して、もう一度お試しください。',
                ),
            });
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      {message && <FormErrorText message={message} />}
      {members.map((member) => {
        const isMe = member.userId === myUserId;
        return (
          <ThemedView key={member.userId} type="backgroundElement" style={styles.row}>
            <View style={styles.avatar}>
              <AvatarPixelCanvas config={member.avatarConfig} size={16} />
            </View>
            <View style={styles.person}>
              <ThemedText numberOfLines={1}>
                {member.displayName}
                {isMe && <ThemedText themeColor="textSecondary">（あなた）</ThemedText>}
              </ThemedText>
              {member.role === 'owner' && (
                <ThemedText type="small" themeColor="textSecondary">
                  オーナー
                </ThemedText>
              )}
            </View>
            {isOwner && !isMe && (
              <RowButton
                label="オーナーにする"
                accessibilityLabel={`${member.displayName}をオーナーにする`}
                disabled={busy}
                onPress={() => handleTransfer(member)}
              />
            )}
            {isOwner && !isMe && (
              <RowButton
                label="削除"
                accessibilityLabel={`${member.displayName}をグループから削除する`}
                destructive
                disabled={busy}
                onPress={() => handleRemove(member)}
              />
            )}
          </ThemedView>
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
      <ThemedText type="small" style={destructive && styles.destructiveText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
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
  destructiveButton: {
    borderColor: '#DC2626',
  },
  destructiveText: {
    color: '#DC2626',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
