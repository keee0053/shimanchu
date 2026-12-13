import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useSignOut } from '@/presentation/queries/auth';
import { useCancelAccountDeletion } from '@/presentation/queries/account-deletion';
import { useMyProfile } from '@/presentation/queries/profiles';

export default function AccountDeletionScreen() {
  const profile = useMyProfile();
  const cancelDeletion = useCancelAccountDeletion();
  const signOut = useSignOut();
  const [error, setError] = useState<string | null>(null);
  const requestedAt = profile.data?.deletionRequestedAt;
  const deadline = requestedAt
    ? new Date(new Date(requestedAt).getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(
        'ja-JP',
      )
    : null;

  const confirmCancellation = () => {
    Alert.alert('削除を取り消しますか？', 'アカウントを元どおり使えるようにします。', [
      { text: 'このまま削除', style: 'cancel' },
      {
        text: '削除を取り消す',
        onPress: () => {
          setError(null);
          cancelDeletion.mutate(undefined, {
            onError: () =>
              setError('削除を取り消せませんでした。期限が過ぎていないか確認してください。'),
          });
        },
      },
    ]);
  };

  const signOutNow = () => {
    signOut.mutate(undefined, {
      onError: () => setError('ログアウトできませんでした。通信状況を確認してください。'),
    });
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.content}>
        <ThemedText type="title">アカウント削除を申請中です</ThemedText>
        <ThemedText>
          {deadline
            ? `${deadline}以降にアカウントと関連データを削除します。削除までは友達やグループのメンバーから非表示です。`
            : 'アカウントの削除を申請しています。'}
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          30日以内に削除を取り消せます。取り消すと、友達やグループに再び表示されます。
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          disabled={cancelDeletion.isPending || profile.isPending}
          onPress={confirmCancellation}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
        >
          <ThemedText>削除を取り消してアカウントを使う</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={signOut.isPending}
          onPress={signOutNow}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        >
          <ThemedText>ログアウト</ThemedText>
        </Pressable>
        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  primaryButton: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.three,
    backgroundColor: '#d9ead3',
    padding: Spacing.three,
  },
  secondaryButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  pressed: { opacity: 0.65 },
  error: { color: '#b42318' },
});
