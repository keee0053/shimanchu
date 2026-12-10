import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { IslandType } from '@/domain/entities/island';
import type { UserProfileView } from '@/domain/entities/profile';
import {
  formatBirthDateJa,
  formatRelativeUpdatedAt,
  resolveVisibleBirthDateAndAge,
} from '@/domain/services/profile-display';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ProfileImage } from '@/presentation/components/profile/profile-image';
import { StateMessage } from '@/presentation/components/state-message';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { GENDER_LABELS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useJstToday } from '@/presentation/hooks/use-jst-today';
import { useUserProfileDisplay } from '@/presentation/hooks/use-user-profile-display';

type ProfileDetailViewProps = {
  userId: string;
};

/**
 * 自分・他人共通のプロフィール表示画面用ビュー（#23）。
 * 画面全体の読み込み・エラー表示とスクロールを担当する
 */
export function ProfileDetailView({ userId }: ProfileDetailViewProps) {
  const { query, isMe, effectivePresence, displayedIsland } = useUserProfileDisplay(userId);

  if (query.isError && query.data === undefined) {
    return (
      <StateMessage
        message="プロフィールを読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{ label: 'もう一度読み込む', onPress: () => void query.refetch() }}
      />
    );
  }

  if (query.isPending || query.data === undefined) {
    return <StateMessage />;
  }

  if (query.data === null) {
    return <StateMessage message="プロフィールが見つかりませんでした。" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.scrollContent}
        >
          <ProfileDetailBody
            profile={query.data}
            isMe={isMe}
            effectivePresence={effectivePresence}
            displayedIsland={displayedIsland}
          />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

/**
 * マイページなど既存の ScrollView の中に埋め込むためのプロフィールカード群（#23）。
 * 読み込み中やエラー時も親画面の設定・ログアウト欄を隠さず、カード枠内で案内する
 */
export function ProfileDetailCards({ userId }: ProfileDetailViewProps) {
  const { query, isMe, effectivePresence, displayedIsland } = useUserProfileDisplay(userId);

  if (query.isError && query.data === undefined) {
    return (
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText themeColor="textSecondary">
          プロフィールを読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void query.refetch()}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
        </Pressable>
      </ThemedView>
    );
  }

  if (query.isPending || query.data === undefined) {
    return (
      <ThemedView type="backgroundElement" style={styles.card}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (query.data === null) {
    return (
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText themeColor="textSecondary">プロフィールが見つかりませんでした。</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ProfileDetailBody
      profile={query.data}
      isMe={isMe}
      effectivePresence={effectivePresence}
      displayedIsland={displayedIsland}
    />
  );
}

function ProfileDetailBody({
  profile,
  isMe,
  effectivePresence,
  displayedIsland,
}: {
  profile: UserProfileView;
  isMe: boolean;
  effectivePresence: UserProfileView['presence'];
  displayedIsland: IslandType | null;
}) {
  const { today } = useJstToday();
  const { birthDate, age } = resolveVisibleBirthDateAndAge({
    birthDate: profile.birthDate,
    age: profile.age,
    visibility: profile.birthDateVisibility,
    today,
  });

  const birthDateAndAgeText =
    birthDate && age !== null
      ? `${formatBirthDateJa(birthDate)}（${age}歳）`
      : age !== null
        ? `${age}歳`
        : null;

  return (
    <View style={styles.cards}>
      <ThemedView type="backgroundElement" style={styles.card}>
        <View style={styles.headerRow}>
          <ProfileImage imagePath={profile.imagePath} size={84} />
          <AvatarPixelCanvas
            config={profile.avatarConfig}
            mode={displayedIsland === 'drifting' ? 'drifting' : 'standing'}
            size={40}
          />
        </View>

        <View style={styles.identity}>
          <ThemedText type="subtitle">{profile.displayName}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            @{profile.publicId}
          </ThemedText>
        </View>

        {isMe && (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/profile-edit')}
              style={({ pressed }) => [
                styles.actionButton,
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold" style={styles.primaryButtonText}>
                プロフィールを編集
              </ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/avatar-edit')}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
            >
              <ThemedView type="backgroundSelected" style={styles.secondaryButtonInner}>
                <ThemedText type="smallBold">アバターを編集</ThemedText>
              </ThemedView>
            </Pressable>
          </View>
        )}
      </ThemedView>

      {displayedIsland && effectivePresence && (
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="small" themeColor="textSecondary">
            今いる島
          </ThemedText>
          <View style={styles.islandRow}>
            <ThemedText type="smallBold">{ISLAND_LABELS[displayedIsland].label}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatRelativeUpdatedAt(effectivePresence.updatedAt)}
            </ThemedText>
          </View>
        </ThemedView>
      )}

      <ThemedView type="backgroundElement" style={styles.card}>
        <DetailRow label="自己紹介" value={profile.bio || '未設定'} />
        {profile.gender !== 'unspecified' && (
          <DetailRow label="性別" value={GENDER_LABELS[profile.gender]} />
        )}
        {birthDateAndAgeText && <DetailRow label="生年月日・年齢" value={birthDateAndAgeText} />}
      </ThemedView>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText>{value}</ThemedText>
    </View>
  );
}

// TODO(#14): テーマカラーの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.four,
  },
  cards: {
    gap: Spacing.three,
  },
  card: {
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  identity: {
    gap: Spacing.half,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  actionButton: {
    flexGrow: 1,
  },
  primaryButton: {
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  secondaryButtonInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
  },
  islandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  detailRow: {
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.75,
  },
});
