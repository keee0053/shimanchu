import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useCancelAccountDeletion } from '@/presentation/queries/account-deletion';
import { useSignOut } from '@/presentation/queries/auth';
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
  const isBusy = cancelDeletion.isPending || signOut.isPending;
  const cannotCancel = isBusy || profile.isPending;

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
    setError(null);
    signOut.mutate(undefined, {
      onError: () => setError('ログアウトできませんでした。通信状況を確認してください。'),
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.heading}>
          <Text style={styles.title}>アカウント削除を申請中です</Text>
          <Text style={styles.subtitle}>
            削除までは、友達やグループのメンバーからあなたは見えません。
          </Text>
        </View>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeEyebrow}>削除予定日</Text>
          <Text style={styles.deadline}>{deadline ?? '確認中…'}</Text>
          <Text style={styles.noticeText}>
            この日以降に、アカウント、プロフィール、友達関係、島の履歴、招待、プロフィール画像を削除します。
          </Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Text style={styles.infoIconText}>i</Text>
          </View>
          <Text style={styles.infoText}>
            削除予定日までなら取り消せます。取り消すと、友達やグループに再び表示されます。
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: cannotCancel, busy: cancelDeletion.isPending }}
            disabled={cannotCancel}
            onPress={confirmCancellation}
            style={({ pressed }) => [
              styles.primaryButton,
              cannotCancel && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            {cancelDeletion.isPending ? (
              <ActivityIndicator color={PROFILE_UI_COLORS.onAccent} />
            ) : (
              <Text style={styles.primaryButtonText}>削除を取り消してアカウントを使う</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isBusy, busy: signOut.isPending }}
            disabled={isBusy}
            onPress={signOutNow}
            style={({ pressed }) => [
              styles.secondaryButton,
              isBusy && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              {signOut.isPending ? 'ログアウト中…' : 'ログアウト'}
            </Text>
          </Pressable>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 36,
    gap: 18,
  },
  heading: {
    marginBottom: 6,
  },
  title: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: 0.2,
    marginBottom: 8,
  },
  subtitle: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  noticeCard: {
    backgroundColor: PROFILE_UI_COLORS.primaryFill,
    borderColor: PROFILE_UI_COLORS.primary,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  noticeEyebrow: {
    color: PROFILE_UI_COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  deadline: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 4,
  },
  noticeText: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  infoCard: {
    alignItems: 'flex-start',
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 16,
  },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accentFill,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    marginRight: 12,
    width: 28,
  },
  infoIconText: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 15,
    fontWeight: '700',
  },
  infoText: {
    color: PROFILE_UI_COLORS.text,
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  secondaryButtonText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
  error: {
    color: PROFILE_UI_COLORS.error,
    fontSize: 13,
    textAlign: 'center',
  },
});
