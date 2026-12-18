import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useGroupIconUrl } from '@/presentation/queries/group-icons';

type GroupIconProps = {
  iconPath?: string | null;
  localUri?: string | null;
  size: number;
  borderRadius: number;
  backgroundColor?: string;
};

/**
 * 非公開バケットの署名付き URL またはローカルプレビュー URI でグループアイコンを表示するコンポーネント。
 * 未設定・読み込み中・取得失敗時は角丸四角のプレースホルダーを表示する
 */
export function GroupIcon({
  iconPath,
  localUri,
  size,
  borderRadius,
  backgroundColor = PROFILE_UI_COLORS.field,
}: GroupIconProps) {
  const signedUrlQuery = useGroupIconUrl(localUri ? null : iconPath);
  const displayUri = localUri ?? signedUrlQuery.data ?? null;

  const boxStyle = {
    width: size,
    height: size,
    borderRadius,
    backgroundColor,
  };

  if (displayUri) {
    return (
      <Image
        source={
          !localUri && iconPath ? { uri: displayUri, cacheKey: iconPath } : { uri: displayUri }
        }
        style={[styles.image, boxStyle]}
        contentFit="cover"
        transition={150}
        accessibilityLabel="グループアイコン"
      />
    );
  }

  return <View style={boxStyle} />;
}

const styles = StyleSheet.create({
  image: {
    overflow: 'hidden',
  },
});
