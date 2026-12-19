import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import type { IslandType } from '@/domain/entities/island';
import type { UserProfileView } from '@/domain/entities/profile';
import {
  formatBirthDateJa,
  formatRelativeUpdatedAt,
  resolveVisibleBirthDateAndAge,
} from '@/domain/services/profile-display';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import {
  BIRTH_DATE_HIDDEN_LABEL,
  GENDER_LABELS,
  PROFILE_UI_COLORS,
} from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useJstToday } from '@/presentation/hooks/use-jst-today';
import { useUserProfileDisplay } from '@/presentation/hooks/use-user-profile-display';
import { useMyFriends } from '@/presentation/queries/friends';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';

type ProfileDetailViewProps = {
  userId: string;
};

/**
 * 自分・他人共通のプロフィール表示画面用ビュー（#23 #140）。
 * 画面全体の読み込み・エラー表示とスクロールを担当する
 */
export function ProfileDetailView({ userId }: ProfileDetailViewProps) {
  const { query, isMe, displayedIsland, displayedUpdatedAt } = useUserProfileDisplay(userId);
  const myFriends = useMyFriends({ enabled: isMe });
  const { today } = useJstToday();

  const header = (
    <Stack.Screen
      options={{
        title: 'プロフィール',
        headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        headerShadowVisible: false,
        headerTintColor: PROFILE_UI_COLORS.text,
        headerTitleStyle: { color: PROFILE_UI_COLORS.text },
      }}
    />
  );

  if (query.isError && query.data === undefined) {
    return (
      <View style={styles.surfaceState}>
        {header}
        <ThemedText style={[styles.stateMessage, styles.designText]}>
          プロフィールを読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void query.refetch()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <ThemedText style={styles.retryButtonText}>もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (query.isPending || query.data === undefined) {
    return (
      <View style={styles.surfaceState}>
        {header}
        <ActivityIndicator size="large" color={PROFILE_UI_COLORS.accent} />
      </View>
    );
  }

  if (query.data === null) {
    return (
      <View style={styles.surfaceState}>
        {header}
        <ThemedText style={[styles.stateMessage, styles.designText]}>
          プロフィールが見つかりませんでした。
        </ThemedText>
      </View>
    );
  }

  const profile = query.data;
  const { birthDate, age } = resolveVisibleBirthDateAndAge({
    birthDate: profile.birthDate,
    age: profile.age,
    visibility: profile.birthDateVisibility,
    today,
  });

  // 非表示にしているときは、行を消さずに「非表示」と出す（本人にも他の人にも）
  const birthDateAndAgeText =
    profile.birthDateVisibility === 'hidden'
      ? BIRTH_DATE_HIDDEN_LABEL
      : birthDate && age !== null
        ? `${formatBirthDateJa(birthDate)}（${age}歳）`
        : age !== null
          ? `${age}歳`
          : null;

  // 読み込めなかったときは人数を出さず「友達」だけにする
  const friendCount = myFriends.isError
    ? null
    : myFriends.data
      ? String(myFriends.data.length)
      : '…';

  const currentLocationText = displayedIsland
    ? displayedUpdatedAt
      ? `${ISLAND_LABELS[displayedIsland].label}（${formatRelativeUpdatedAt(displayedUpdatedAt)}）`
      : ISLAND_LABELS[displayedIsland].label
    : null;

  return (
    <View style={styles.designContainer}>
      {header}
      <SafeAreaView edges={['bottom']} style={styles.designContainer}>
        <ScrollView
          style={styles.designContainer}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.redesignContent}
        >
          <ProfileHeroCard profile={profile} displayedIsland={displayedIsland} isMe={isMe} />

          {isMe ? (
            <View style={styles.metaRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  friendCount === null ? '友達一覧を開く' : `友達 ${friendCount}人。友達一覧を開く`
                }
                hitSlop={Spacing.two}
                // 友達一覧は友達タブにまとめている。プロフィールの画面を残さずにタブへ戻る（#160）
                onPress={() => router.dismissTo('/friends')}
                style={({ pressed }) => [styles.friendsChip, pressed && styles.pressed]}
              >
                <FriendsIcon color={PROFILE_UI_COLORS.accentMutedText} />
                <ThemedText style={styles.friendsLabel}>友達</ThemedText>
                {friendCount !== null && (
                  <ThemedText style={styles.friendsCount}>{friendCount}</ThemedText>
                )}
                <ChevronRightIcon color={PROFILE_UI_COLORS.textSecondary} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="プロフィールを編集"
                hitSlop={Spacing.two}
                onPress={() => router.push('/profile-edit')}
                style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
              >
                <EditPencilIcon color={PROFILE_UI_COLORS.text} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.friendDetailGap} />
          )}

          <View style={styles.detailCard}>
            {birthDateAndAgeText && (
              <ProfileCardDetailRow label="生年月日" value={birthDateAndAgeText} />
            )}
            <ProfileCardDetailRow label="性別" value={GENDER_LABELS[profile.gender]} />
            <ProfileCardDetailRow label="ひとこと" value={profile.bio || '未設定'} />
            {!isMe && currentLocationText && (
              <ProfileCardDetailRow label="現在地" value={currentLocationText} />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ProfileHeroCard({
  profile,
  displayedIsland,
  isMe,
}: {
  profile: UserProfileView;
  displayedIsland: IslandType | null;
  isMe: boolean;
}) {
  const signedUrlQuery = useProfileImageUrl(profile.imagePath);
  const signedUrl = signedUrlQuery.data ?? null;
  const imageKey = profile.imagePath && signedUrl ? `${profile.imagePath}:${signedUrl}` : null;
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const hasImage = Boolean(imageKey && failedImageKey !== imageKey);

  return (
    <View style={[styles.heroCard, !isMe && styles.friendHeroCard]}>
      {hasImage && signedUrl ? (
        <Image
          source={{ uri: signedUrl, cacheKey: profile.imagePath ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onError={() => setFailedImageKey(imageKey)}
          accessibilityLabel="プロフィール画像"
        />
      ) : (
        <View style={styles.heroAvatarWrap}>
          <AvatarPixelCanvas
            config={profile.avatarConfig}
            mode={displayedIsland === 'drifting' ? 'drifting' : 'standing'}
            size={84}
          />
        </View>
      )}

      <View style={[styles.heroOverlay, hasImage && styles.heroScrim]}>
        <ThemedText
          numberOfLines={1}
          style={[styles.heroName, hasImage ? styles.heroTextLight : styles.designText]}
        >
          {profile.displayName}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[
            styles.heroPublicId,
            hasImage ? styles.heroSubtextLight : styles.designTextSecondary,
          ]}
        >
          @{profile.publicId}
        </ThemedText>
      </View>
    </View>
  );
}

function ProfileCardDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <ThemedText style={styles.cardDetailLabel}>{label}</ThemedText>
      <ThemedText style={styles.cardDetailValue}>{value}</ThemedText>
    </View>
  );
}

function FriendsIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M16 3.13a4 4 0 0 1 0 7.75M22 21v-1a6 6 0 0 0-4-5.65"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChevronRightIcon({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="m9 6 6 6-6 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function EditPencilIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16.862 3.487a2.121 2.121 0 1 1 3 3L7.5 18.85 3 20l1.15-4.5L16.862 3.487Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="m14.5 5.85 3 3"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  designContainer: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  designText: {
    color: PROFILE_UI_COLORS.text,
  },
  designTextSecondary: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  surfaceState: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  stateMessage: {
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: PROFILE_UI_COLORS.primary,
    paddingVertical: Spacing.two + 4,
    paddingHorizontal: Spacing.four,
    borderRadius: 999,
  },
  retryButtonText: {
    color: PROFILE_UI_COLORS.onPrimary,
    fontWeight: '700',
  },
  redesignContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
  },
  heroCard: {
    width: '100%',
    aspectRatio: 320 / 235,
    backgroundColor: PROFILE_UI_COLORS.card,
    borderRadius: 28,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendHeroCard: {
    backgroundColor: PROFILE_UI_COLORS.field,
  },
  friendDetailGap: {
    height: 36,
  },
  heroAvatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 56,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 2,
  },
  heroName: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  heroPublicId: {
    fontSize: 13,
    lineHeight: 18,
  },
  heroScrim: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  heroTextLight: {
    color: '#FFFFFF',
  },
  heroSubtextLight: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  friendsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingLeft: 14,
    paddingRight: 12,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
  },
  friendsLabel: {
    fontSize: 14,
    lineHeight: 20,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  friendsCount: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1.5,
    borderColor: PROFILE_UI_COLORS.editButtonBorder,
  },
  detailCard: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 28,
    padding: Spacing.four,
    gap: 20,
    minHeight: 210,
  },
  cardDetailLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  cardDetailValue: {
    fontSize: 16,
    lineHeight: 24,
    color: PROFILE_UI_COLORS.text,
  },
  detailRow: {
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.75,
  },
});
