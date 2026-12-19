import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AvatarConfig } from '@/domain/entities/avatar';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';

type PersonAvatarCircleProps = {
  displayName: string;
  avatarConfig: AvatarConfig;
  /** プロフィール画像パス。未設定または取得失敗時はアバターを表示する */
  imagePath: string | null;
  /** 丸の直径 */
  size: number;
  backgroundColor?: string;
};

/** 人の丸アイコン。プロフィール画像があれば画像、なければアバターを表示する */
export function PersonAvatarCircle({
  displayName,
  avatarConfig,
  imagePath,
  size,
  backgroundColor = PROFILE_UI_COLORS.field,
}: PersonAvatarCircleProps) {
  const signedUrlQuery = useProfileImageUrl(imagePath);
  const signedUrl = signedUrlQuery.data ?? null;
  const imageKey = imagePath && signedUrl ? `${imagePath}:${signedUrl}` : null;
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const hasImage = Boolean(imageKey && failedImageKey !== imageKey);

  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
      ]}
    >
      {hasImage && signedUrl ? (
        <Image
          source={{ uri: signedUrl, cacheKey: imagePath ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onError={() => setFailedImageKey(imageKey)}
          accessibilityLabel={`${displayName}のプロフィール画像`}
        />
      ) : (
        <AvatarPixelCanvas config={avatarConfig} size={Math.round((size * 2) / 3)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
