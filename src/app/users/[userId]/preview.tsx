import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatRelativeUpdatedAt } from '@/domain/services/profile-display';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ProfileImage } from '@/presentation/components/profile/profile-image';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';
import { useUserProfileDisplay } from '@/presentation/hooks/use-user-profile-display';

/**
 * 簡易プロフィール（シート）。島でアバターを押したときに表示する（#23）
 */
export default function UserPreviewSheet() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const theme = useTheme();
  const { query, effectivePresence, displayedIsland } = useUserProfileDisplay(userId);

  const renderContent = () => {
    if (!userId || query.data === null) {
      return (
        <ThemedText themeColor="textSecondary">プロフィールが見つかりませんでした。</ThemedText>
      );
    }

    if (query.isError && query.data === undefined) {
      return (
        <View style={styles.stateBox}>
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
        </View>
      );
    }

    if (query.isPending || query.data === undefined) {
      return <ActivityIndicator style={styles.loader} />;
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
            <ThemedText type="subtitle" numberOfLines={1}>
              {profile.displayName}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              @{profile.publicId}
            </ThemedText>
          </View>
        </View>

        {displayedIsland && effectivePresence && (
          <ThemedView type="backgroundElement" style={styles.presenceBox}>
            <ThemedText type="smallBold">{ISLAND_LABELS[displayedIsland].label}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatRelativeUpdatedAt(effectivePresence.updatedAt)}
            </ThemedText>
          </ThemedView>
        )}

        <Pressable
          accessibilityRole="button"
          // シートを詳細の画面に置き換える（閉じてから進むと、閉じる途中で進めないことがある）
          onPress={() => router.replace({ pathname: '/users/[userId]', params: { userId } })}
          style={({ pressed }) => [styles.detailButton, pressed && styles.pressed]}
        >
          <ThemedText type="smallBold" style={styles.detailButtonText}>
            プロフィール詳細を見る
          </ThemedText>
        </Pressable>
      </>
    );
  };

  return (
    // シート（formSheet）では、ScrollView をシートの中身のいちばん外側に置く
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
    >
      {renderContent()}
    </ScrollView>
  );
}

// TODO(#14): テーマカラーの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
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
  presenceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: Spacing.three,
  },
  detailButton: {
    marginTop: Spacing.one,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 12,
  },
  detailButtonText: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.75,
  },
});
