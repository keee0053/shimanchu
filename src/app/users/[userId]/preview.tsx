import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatRelativeUpdatedAt } from '@/domain/services/profile-display';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ProfileImage } from '@/presentation/components/profile/profile-image';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useUserProfileDisplay } from '@/presentation/hooks/use-user-profile-display';

/**
 * 簡易プロフィール（シート）。島でアバターを押したときに表示する（#23）
 */
export default function UserPreviewSheet() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const { query, displayedIsland, displayedUpdatedAt } = useUserProfileDisplay(userId);

  const renderContent = () => {
    if (!userId || query.data === null) {
      return <Text style={styles.secondaryText}>プロフィールが見つかりませんでした。</Text>;
    }

    if (query.isError && query.data === undefined) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.secondaryText}>
            プロフィールを読み込めませんでした。通信状況を確認して、もう一度お試しください。
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void query.refetch()}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.retryLink}>もう一度読み込む</Text>
          </Pressable>
        </View>
      );
    }

    if (query.isPending || query.data === undefined) {
      return <ActivityIndicator color={PROFILE_UI_COLORS.accent} style={styles.loader} />;
    }

    const profile = query.data;

    return (
      <>
        <View style={styles.headerRow}>
          <ProfileImage imagePath={profile.imagePath} size={64} />
          <AvatarPixelCanvas
            config={profile.avatarConfig}
            mode={displayedIsland === 'drifting' ? 'drifting' : 'standing'}
            size={32}
          />
          <View style={styles.identity}>
            <Text style={styles.displayName} numberOfLines={1}>
              {profile.displayName}
            </Text>
            <Text style={styles.secondaryText} numberOfLines={1}>
              @{profile.publicId}
            </Text>
          </View>
        </View>

        {displayedIsland && (
          <View style={styles.presenceBox}>
            <Text style={styles.presenceLabel}>{ISLAND_LABELS[displayedIsland].label}</Text>
            {displayedUpdatedAt && (
              <Text style={styles.secondaryText}>
                {formatRelativeUpdatedAt(displayedUpdatedAt)}
              </Text>
            )}
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          // シートを詳細の画面に置き換える（閉じてから進むと、閉じる途中で進めないことがある）
          onPress={() => router.replace({ pathname: '/users/[userId]', params: { userId } })}
          style={({ pressed }) => [styles.detailButton, pressed && styles.pressed]}
        >
          <Text style={styles.detailButtonText}>プロフィール詳細を見る</Text>
        </Pressable>
      </>
    );
  };

  return (
    // シート（formSheet）では、ScrollView をシートの中身のいちばん外側に置く
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {renderContent()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  loader: {
    paddingVertical: Spacing.four,
  },
  stateBox: {
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  displayName: {
    fontSize: 20,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
  },
  secondaryText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  retryLink: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  presenceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    backgroundColor: PROFILE_UI_COLORS.field,
    padding: Spacing.three,
  },
  presenceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
  },
  detailButton: {
    marginTop: Spacing.one,
    backgroundColor: PROFILE_UI_COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onAccent,
  },
  pressed: {
    opacity: 0.75,
  },
});
