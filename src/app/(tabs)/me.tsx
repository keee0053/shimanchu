import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  SettingsActionRow,
  SettingsButtonRow,
  SettingsLinkRow,
  SettingsSection,
} from '@/presentation/components/settings/settings-menu';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { BottomTabInset, Spacing } from '@/presentation/constants/theme';
import { useRequestAccountDeletion } from '@/presentation/queries/account-deletion';
import { useSignOut } from '@/presentation/queries/auth';
import { useMyProfile } from '@/presentation/queries/profiles';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * マイページ／設定（下のタブ）。アカウント・プライバシー・その他の設定を並べる（#23 #42 #140）
 */
export default function MyPageScreen() {
  const myUserId = useAuthStore((s) => s.userId);
  const profile = useMyProfile();
  const signOut = useSignOut();
  const requestDeletion = useRequestAccountDeletion();
  const [error, setError] = useState<string | null>(null);

  const confirmSignOut = () => {
    Alert.alert('ログアウトしますか？', 'この端末に保存された登録場所も削除されます。', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ログアウト',
        onPress: () => {
          setError(null);
          signOut.mutate(undefined, {
            onError: () => setError('ログアウトできませんでした。通信状況を確認してください。'),
          });
        },
      },
    ]);
  };

  const confirmDeletion = () => {
    Alert.alert(
      'アカウントを削除しますか？',
      '申請後すぐに友達やグループから非表示になります。30日後にアカウント、プロフィール、友達関係、島の履歴、招待、プロフィール画像が削除されます。30日以内に再ログインすれば取り消せます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除を申請する',
          style: 'destructive',
          onPress: () => {
            setError(null);
            requestDeletion.mutate(undefined, {
              onError: () =>
                setError(
                  '削除を申請できませんでした。通信状況を確認して、もう一度お試しください。',
                ),
            });
          },
        },
      ],
      { cancelable: true },
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <SettingsSection title="アカウント">
            {myUserId ? (
              <SettingsButtonRow
                title="プロフィール"
                isLast
                onPress={() =>
                  router.push({ pathname: '/users/[userId]', params: { userId: myUserId } })
                }
              />
            ) : null}
          </SettingsSection>

          <SettingsSection title="プライバシー">
            <SettingsLinkRow href="/settings/presence" title="位置情報の共有" />
            <View style={styles.readOnlyRow}>
              <ThemedText style={styles.rowText}>プロフィール公開</ThemedText>
              <ThemedText style={styles.rowSubText}>
                グループ内全員に公開（変更できません）
              </ThemedText>
            </View>
            <SettingsLinkRow href={'/settings/places' as Href} title="家・学校の場所登録" isLast />
          </SettingsSection>

          <SettingsSection title="その他">
            <SettingsLinkRow href={'/terms' as Href} title="利用規約" />
            <SettingsLinkRow href={'/privacy' as Href} title="プライバシーポリシー" />
            <SettingsActionRow
              title={signOut.isPending ? 'ログアウト中…' : 'ログアウト'}
              disabled={signOut.isPending || requestDeletion.isPending}
              onPress={confirmSignOut}
            />
            <SettingsActionRow
              title={requestDeletion.isPending ? '申請中…' : 'アカウント削除'}
              destructive
              isLast
              disabled={signOut.isPending || requestDeletion.isPending || profile.isPending}
              onPress={confirmDeletion}
            />
          </SettingsSection>

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four + 4,
    paddingTop: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.four + 4,
  },
  readOnlyRow: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(92, 84, 75, 0.16)',
  },
  rowText: {
    fontSize: 15,
    lineHeight: 21,
    color: PROFILE_UI_COLORS.text,
    fontWeight: '500',
  },
  rowSubText: {
    fontSize: 12,
    lineHeight: 16,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  error: {
    color: PROFILE_UI_COLORS.error,
    fontSize: 13,
  },
});
