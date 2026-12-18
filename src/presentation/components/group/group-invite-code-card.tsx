import { useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { formatGroupInviteCode } from '@/domain/services/group-invite-code';
import { confirmAction } from '@/presentation/components/confirm-dialog';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import {
  useGroupInviteCode,
  useRegenerateGroupInviteCode,
} from '@/presentation/queries/group-join-requests';

const REGENERATE_FAILURE_MESSAGE = {
  not_group_member: 'このグループのメンバーではなくなったため、招待コードを作り直せません。',
  account_deletion_requested: 'アカウントの削除を申し込んでいるため、招待コードを作り直せません。',
} as const;

type GroupInviteCodeCardProps = {
  groupId: string;
  groupName: string;
};

/**
 * グループの招待コード（#186）。コードを ABCD-2345 の形で見せ、共有シートで送れるようにする。
 * コピーは共有シートの「コピー」でできる（クリップボードのためにネイティブのモジュールを足さないため）
 */
export function GroupInviteCodeCard({ groupId, groupName }: GroupInviteCodeCardProps) {
  const code = useGroupInviteCode(groupId);
  const regenerate = useRegenerateGroupInviteCode(groupId);
  const [message, setMessage] = useState<string | null>(null);

  const formatted = code.data ? formatGroupInviteCode(code.data) : null;

  const handleShare = () => {
    if (!formatted) return;
    setMessage(null);
    Share.share({
      message: `しまんちゅの島「${groupName}」の招待コード: ${formatted}\nアプリの「島を追加」から「コード・招待で参加」に入力してください。`,
    }).catch(() => setMessage('共有できませんでした。もう一度お試しください。'));
  };

  const handleRegenerate = () => {
    confirmAction({
      title: '招待コードを作り直しますか？',
      message:
        '今のコードは使えなくなります。今のコードで届いていて、まだ承認していない参加申請も取り消されます。',
      confirmLabel: '作り直す',
      destructive: true,
      onConfirm: () => {
        setMessage(null);
        regenerate.mutate(undefined, {
          onSuccess: (result) =>
            setMessage(
              result.ok
                ? '新しい招待コードにしました。'
                : REGENERATE_FAILURE_MESSAGE[result.reason],
            ),
          onError: () =>
            setMessage(
              '招待コードを作り直せませんでした。通信状況を確認して、もう一度お試しください。',
            ),
        });
      },
    });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.label}>招待コード</Text>
      <View style={styles.codeRow}>
        <View style={styles.codeBox}>
          {formatted ? (
            <Text
              selectable
              accessibilityLabel={`招待コード ${formatted.split('').join(' ')}`}
              style={styles.codeText}
            >
              {formatted}
            </Text>
          ) : code.isError ? (
            <Text style={styles.subText}>読み込めませんでした</Text>
          ) : (
            <ActivityIndicator color={PROFILE_UI_COLORS.accent} />
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="招待コードを共有"
          accessibilityState={{ disabled: !formatted }}
          disabled={!formatted}
          onPress={handleShare}
          style={({ pressed }) => [
            styles.shareButton,
            !formatted && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.shareButtonText}>共有</Text>
        </Pressable>
      </View>

      <Text style={styles.subText}>
        このコードを知っている人は、参加申請を送れます。メンバーの誰かが承認すると参加できます。
      </Text>

      {code.isError ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void code.refetch()}
          style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}
        >
          <Text style={styles.textButtonText}>もう一度読み込む</Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !formatted || regenerate.isPending }}
          disabled={!formatted || regenerate.isPending}
          onPress={handleRegenerate}
          style={({ pressed }) => [
            styles.textButton,
            (!formatted || regenerate.isPending) && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.textButtonText}>コードを作り直す</Text>
        </Pressable>
      )}

      {message && <Text style={styles.subText}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 20,
    padding: 16,
    gap: 10,
  },
  label: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.text,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  codeBox: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  codeText: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
    color: PROFILE_UI_COLORS.text,
  },
  shareButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onAccent,
  },
  subText: {
    fontSize: 12,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  textButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  textButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
