import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileDetailCards } from '@/presentation/components/profile/profile-detail-view';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { BottomTabInset, Spacing } from '@/presentation/constants/theme';
import { useRequestAccountDeletion } from '@/presentation/queries/account-deletion';
import { useSignOut } from '@/presentation/queries/auth';
import { useMyProfile } from '@/presentation/queries/profiles';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * マイページ（下のタブ）。自分のプロフィールと設定の項目をここに直接並べる（#23 #42）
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
          text: '削除を申請',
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
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <ThemedText type="title">マイページ</ThemedText>

          {myUserId ? <ProfileDetailCards userId={myUserId} /> : null}

          <Section title="アカウント">
            <SettingsLink href="/profile-edit" title="プロフィールを確認・編集" />
            <SettingsLink href="/avatar-edit" title="アバターを編集" />
          </Section>

          <Section title="プライバシー">
            <SettingsLink href="/settings/presence" title="グループごとの位置情報共有" />
            <View style={styles.readOnlyRow}>
              <ThemedText>プロフィール公開</ThemedText>
              <ThemedText themeColor="textSecondary">
                グループ内全員に公開（変更できません）
              </ThemedText>
            </View>
            <SettingsLink href={'/settings/places' as Href} title="家・学校の場所登録" />
          </Section>

          <Section title="その他">
            <SettingsLink href={'/terms' as Href} title="利用規約" />
            <SettingsLink href={'/privacy' as Href} title="プライバシーポリシー" />
            <ActionButton
              title={signOut.isPending ? 'ログアウト中…' : 'ログアウト'}
              disabled={signOut.isPending || requestDeletion.isPending}
              onPress={confirmSignOut}
            />
            <ActionButton
              title={requestDeletion.isPending ? '申請中…' : 'アカウント削除'}
              destructive
              disabled={signOut.isPending || requestDeletion.isPending || profile.isPending}
              onPress={confirmDeletion}
            />
          </Section>

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">{title}</ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {children}
      </ThemedView>
    </View>
  );
}

function SettingsLink({ href, title }: { href: Href; title: string }) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.row} accessibilityRole="link">
        <ThemedText>{title}</ThemedText>
        <ThemedText themeColor="textSecondary">›</ThemedText>
      </Pressable>
    </Link>
  );
}

function ActionButton({
  title,
  onPress,
  disabled,
  destructive = false,
}: {
  title: string;
  onPress: () => void;
  disabled: boolean;
  destructive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <ThemedText style={destructive ? styles.destructive : undefined}>{title}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // 下のタブバーが画面の上に重なるので、最後の項目が隠れないように下を空ける
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.four + BottomTabInset,
    gap: Spacing.four,
  },
  section: { gap: Spacing.two },
  card: { borderRadius: Spacing.three, paddingHorizontal: Spacing.three },
  row: {
    minHeight: 52,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#80808055',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  readOnlyRow: { minHeight: 58, justifyContent: 'center', gap: Spacing.one },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.55 },
  destructive: { color: '#b42318' },
  error: { color: '#b42318' },
});
