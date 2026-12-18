import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirmAction } from '@/presentation/components/confirm-dialog';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useLeaveGroup } from '@/presentation/queries/groups';

type LeaveGroupButtonProps = {
  groupId: string;
  groupName: string;
  iconPath: string | null;
  isOwner: boolean;
  /** 自分を含むメンバーの人数 */
  memberCount: number;
};

/** グループからの退出（#28）。誰でも退出できる */
export function LeaveGroupButton({
  groupId,
  groupName,
  iconPath,
  isOwner,
  memberCount,
}: LeaveGroupButtonProps) {
  const leave = useLeaveGroup(groupId);
  const [message, setMessage] = useState<string | null>(null);

  const handlePress = () => {
    if (leave.isPending) return;
    // 退出したあとどうなるかを、確認ダイアログで伝える（DB のトリガーと同じ: #59）
    const detail =
      memberCount <= 1
        ? 'あなたが最後のメンバーなので、グループは消えます。'
        : isOwner
          ? 'オーナーは、一番古くから参加しているメンバーに自動で譲られます。もう一度参加するには、メンバーから招待してもらう必要があります。'
          : 'もう一度参加するには、メンバーから招待してもらう必要があります。';
    confirmAction({
      title: `「${groupName}」から退出しますか？`,
      message: detail,
      confirmLabel: '退出する',
      destructive: true,
      onConfirm: () => {
        setMessage(null);
        leave.mutate(
          { iconPathToDelete: isOwner && memberCount <= 1 ? iconPath : null },
          {
            // ホームに戻る。ホームでは残りのグループが開く
            onSuccess: () => router.back(),
            onError: () =>
              setMessage(
                'グループから退出できませんでした。通信状況を確認して、もう一度お試しください。',
              ),
          },
        );
      },
    });
  };

  return (
    <View style={styles.container}>
      {message && <FormErrorText message={message} />}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: leave.isPending }}
        disabled={leave.isPending}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.button,
          leave.isPending && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.buttonText}>{leave.isPending ? '退出中...' : 'グループから退出'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  button: {
    backgroundColor: PROFILE_UI_COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    color: PROFILE_UI_COLORS.onPrimary,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
});
