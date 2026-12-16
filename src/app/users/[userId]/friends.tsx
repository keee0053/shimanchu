import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { FriendPerson } from '@/domain/repositories/friend-repository';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useMyFriends } from '@/presentation/queries/group-invitations';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';
import { useMyProfile } from '@/presentation/queries/profiles';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * 自分の友達一覧画面（プロフィール詳細の「友達」リンクから開く）
 */
export default function UserFriendsScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const myUserId = useAuthStore((s) => s.userId);
  const isMe = Boolean(userId && myUserId === userId);
  const myProfile = useMyProfile({ enabled: isMe });
  const myFriends = useMyFriends({ enabled: isMe });

  const sortedFriends = useMemo(() => {
    if (!myFriends.data) return [];
    return [...myFriends.data].sort((a, b) => a.displayName.localeCompare(b.displayName, 'ja'));
  }, [myFriends.data]);

  const header = (
    <Stack.Screen
      options={{
        title: myProfile.data?.displayName || '友達',
        headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        headerShadowVisible: false,
        headerTintColor: PROFILE_UI_COLORS.text,
        headerTitleStyle: { color: PROFILE_UI_COLORS.text },
      }}
    />
  );

  if (!isMe) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ThemedText style={styles.stateMessage}>
          このユーザーの友達一覧は表示できません。
        </ThemedText>
      </View>
    );
  }

  if (myFriends.isError && myFriends.data === undefined) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ThemedText style={styles.stateMessage}>
          友達一覧を読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void myFriends.refetch()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <ThemedText style={styles.retryButtonText}>もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (myFriends.isPending || myFriends.data === undefined) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ActivityIndicator size="large" color={PROFILE_UI_COLORS.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {header}
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <FlatList
          data={sortedFriends}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={[
            styles.listContent,
            sortedFriends.length === 0 && styles.emptyListContent,
          ]}
          ListEmptyComponent={
            <ThemedText style={styles.emptyMessage}>まだ友達がいません</ThemedText>
          }
          renderItem={({ item }) => <FriendRow item={item} />}
        />
      </SafeAreaView>
    </View>
  );
}

function FriendRow({ item }: { item: FriendPerson }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/users/[userId]', params: { userId: item.userId } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <FriendAvatarCircle item={item} />
      <View style={styles.identity}>
        <ThemedText style={styles.displayName} numberOfLines={1}>
          {item.displayName}
        </ThemedText>
        <ThemedText style={styles.publicId} numberOfLines={1}>
          @{item.publicId}
        </ThemedText>
      </View>
    </Pressable>
  );
}

function FriendAvatarCircle({ item }: { item: FriendPerson }) {
  const signedUrlQuery = useProfileImageUrl(item.imagePath);
  const signedUrl = signedUrlQuery.data ?? null;
  const hasImage = Boolean(signedUrl && item.imagePath);

  return (
    <View style={styles.avatarCircle}>
      {hasImage && signedUrl ? (
        <Image
          source={{ uri: signedUrl, cacheKey: item.imagePath ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`${item.displayName}のプロフィール画像`}
        />
      ) : (
        <AvatarPixelCanvas config={item.avatarConfig} size={36} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  safeArea: {
    flex: 1,
  },
  stateContainer: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  stateMessage: {
    textAlign: 'center',
    color: PROFILE_UI_COLORS.text,
  },
  emptyMessage: {
    textAlign: 'center',
    color: PROFILE_UI_COLORS.textSecondary,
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
  listContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three + 4,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three + 4,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: PROFILE_UI_COLORS.field,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  displayName: {
    color: PROFILE_UI_COLORS.text,
    fontWeight: '700',
  },
  publicId: {
    fontSize: 13,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.75,
  },
});
