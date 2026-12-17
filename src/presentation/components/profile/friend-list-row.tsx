import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FriendPerson } from '@/domain/repositories/friend-repository';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';

/** 友達一覧の各行（タップでその友達のプロフィール詳細を開く） */
export function FriendListRow({ item }: { item: FriendPerson }) {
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
  const imageKey = item.imagePath && signedUrl ? `${item.imagePath}:${signedUrl}` : null;
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const hasImage = Boolean(imageKey && failedImageKey !== imageKey);

  return (
    <View style={styles.avatarCircle}>
      {hasImage && signedUrl ? (
        <Image
          source={{ uri: signedUrl, cacheKey: item.imagePath ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onError={() => setFailedImageKey(imageKey)}
          accessibilityLabel={`${item.displayName}のプロフィール画像`}
        />
      ) : (
        <AvatarPixelCanvas config={item.avatarConfig} size={36} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
