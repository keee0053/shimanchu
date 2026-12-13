import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { confirmAction } from '@/presentation/components/confirm-dialog';
import { FormErrorText } from '@/presentation/components/form/form-field';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useLeaveGroup } from '@/presentation/queries/groups';

type LeaveGroupButtonProps = {
  groupId: string;
  groupName: string;
  isOwner: boolean;
  /** 自分を含むメンバーの人数 */
  memberCount: number;
};

/** グループからの退出（#28）。誰でも退出できる */
export function LeaveGroupButton({
  groupId,
  groupName,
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
        leave.mutate(undefined, {
          // ホームに戻る。ホームでは残りのグループが開く
          onSuccess: () => router.back(),
          onError: () =>
            setMessage(
              'グループから退出できませんでした。通信状況を確認して、もう一度お試しください。',
            ),
        });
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
        <ThemedText style={styles.buttonText}>
          {leave.isPending ? '退出中...' : 'グループから退出'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  button: {
    borderWidth: 1,
    borderColor: '#DC2626',
    paddingVertical: Spacing.three,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#DC2626',
    fontWeight: 700,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
