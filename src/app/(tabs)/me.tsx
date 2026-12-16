import { type Href, router } from 'expo-router';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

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
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <Section title="アカウント">
            {myUserId ? (
              <RowButton
                title="プロフィール"
                isLast
                onPress={() =>
                  router.push({ pathname: '/users/[userId]', params: { userId: myUserId } })
                }
              />
            ) : null}
          </Section>

          <Section title="プライバシー">
            <SettingsLink href="/settings/presence" title="位置情報の共有" />
            <View style={styles.readOnlyRow}>
              <ThemedText style={styles.rowText}>プロフィール公開</ThemedText>
              <ThemedText style={styles.rowSubText}>
                グループ内全員に公開（変更できません）
              </ThemedText>
            </View>
            <SettingsLink href={'/settings/places' as Href} title="家・学校の場所登録" isLast />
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
              isLast
              disabled={signOut.isPending || requestDeletion.isPending || profile.isPending}
              onPress={confirmDeletion}
            />
          </Section>

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function SettingsLink({
  href,
  title,
  isLast = false,
}: {
  href: Href;
  title: string;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, isLast && styles.lastRow, pressed && styles.pressed]}
    >
      <ThemedText style={styles.rowText}>{title}</ThemedText>
      <ChevronIcon />
    </Pressable>
  );
}

function RowButton({
  title,
  onPress,
  isLast = false,
}: {
  title: string;
  onPress: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, isLast && styles.lastRow, pressed && styles.pressed]}
    >
      <ThemedText style={styles.rowText}>{title}</ThemedText>
      <ChevronIcon />
    </Pressable>
  );
}

function ActionButton({
  title,
  onPress,
  disabled,
  destructive = false,
  isLast = false,
}: {
  title: string;
  onPress: () => void;
  disabled: boolean;
  destructive?: boolean;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isLast && styles.lastRow,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <ThemedText style={[styles.rowText, destructive && styles.destructive]}>{title}</ThemedText>
    </Pressable>
  );
}

function ChevronIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6l6 6-6 6"
        stroke={PROFILE_UI_COLORS.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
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
  // 下のタブバーが画面の上に重なるので、最後の項目が隠れないように下を空ける
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.four + BottomTabInset,
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 16,
    paddingHorizontal: Spacing.three + 2,
  },
  row: {
    minHeight: 54,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(92, 84, 75, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  rowText: {
    fontSize: 15,
    color: PROFILE_UI_COLORS.text,
  },
  rowSubText: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  readOnlyRow: {
    minHeight: 60,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(92, 84, 75, 0.25)',
    justifyContent: 'center',
    gap: 2,
  },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.55 },
  destructive: { color: PROFILE_UI_COLORS.error },
  error: { color: PROFILE_UI_COLORS.error },
});
