import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AvatarConfig } from '@/domain/entities/avatar';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useProfileImageUrl } from '@/presentation/queries/profile-images';

type PersonRowProps = {
  displayName: string;
  avatarConfig: AvatarConfig;
  /** プロフィール画像パス。未設定または取得失敗時はアバターを表示する */
  imagePath?: string | null;
  /** 名前の下に小さく出す文字（公開 ID など） */
  subtitle?: string;
  /** 押したとき（プロフィールを開くなど）。なければ押せない */
  onPress?: () => void;
  /** 右側に並べるボタン */
  children?: ReactNode;
};

/** 友達・友達申請の1人分の行（丸アイコン・名前・公開 ID・右側の操作ボタン） */
export function PersonRow({
  displayName,
  avatarConfig,
  imagePath = null,
  subtitle,
  onPress,
  children,
}: PersonRowProps) {
  const person = (
    <>
      <PersonAvatarCircle
        displayName={displayName}
        avatarConfig={avatarConfig}
        imagePath={imagePath}
      />
      <View style={styles.person}>
        <ThemedText style={styles.displayName} numberOfLines={1}>
          {displayName}
        </ThemedText>
        {subtitle && (
          <ThemedText style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>
    </>
  );

  return (
    <View style={styles.row}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${displayName}のプロフィールを開く`}
          onPress={onPress}
          style={({ pressed }) => [styles.personArea, pressed && styles.pressed]}
        >
          {person}
        </Pressable>
      ) : (
        <View style={styles.personArea}>{person}</View>
      )}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

function PersonAvatarCircle({
  displayName,
  avatarConfig,
  imagePath,
}: {
  displayName: string;
  avatarConfig: AvatarConfig;
  imagePath: string | null;
}) {
  const signedUrlQuery = useProfileImageUrl(imagePath);
  const signedUrl = signedUrlQuery.data ?? null;
  const imageKey = imagePath && signedUrl ? `${imagePath}:${signedUrl}` : null;
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const hasImage = Boolean(imageKey && failedImageKey !== imageKey);

  return (
    <View style={styles.avatarCircle}>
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
        <AvatarPixelCanvas config={avatarConfig} size={32} />
      )}
    </View>
  );
}

type RowActionButtonProps = {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  primary?: boolean;
  destructive?: boolean;
  disabled?: boolean;
};

/** 行の右側に置く小さなボタン */
export function RowActionButton({
  label,
  accessibilityLabel,
  onPress,
  primary = false,
  destructive = false,
  disabled = false,
}: RowActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primaryButton,
        destructive && styles.destructiveButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <ThemedText
        style={[
          styles.buttonText,
          primary && styles.primaryText,
          destructive && styles.destructiveText,
        ]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: 18,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
  },
  personArea: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: PROFILE_UI_COLORS.field,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  person: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  displayName: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    flexShrink: 0,
  },
  button: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  buttonText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    borderColor: PROFILE_UI_COLORS.accent,
  },
  primaryText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  destructiveButton: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.error,
  },
  destructiveText: {
    color: PROFILE_UI_COLORS.error,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
