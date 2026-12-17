import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { AvatarConfig } from '@/domain/entities/avatar';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';

type PersonRowProps = {
  displayName: string;
  avatarConfig: AvatarConfig;
  /** 名前の下に小さく出す文字（公開 ID など） */
  subtitle?: string;
  /** 押したとき（プロフィールを開くなど）。なければ押せない */
  onPress?: () => void;
  /** 右側に並べるボタン */
  children?: ReactNode;
};

/**
 * 友達・友達申請の1人分の行（アバター・名前・右側のボタン）。
 * TODO(#145): 主要画面の UI がマージされたら、friend-list-row のデザインに合わせる
 */
export function PersonRow({
  displayName,
  avatarConfig,
  subtitle,
  onPress,
  children,
}: PersonRowProps) {
  const person = (
    <>
      <View style={styles.avatar}>
        <AvatarPixelCanvas config={avatarConfig} size={16} />
      </View>
      <View style={styles.person}>
        <ThemedText numberOfLines={1}>{displayName}</ThemedText>
        {subtitle && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        )}
      </View>
    </>
  );

  return (
    <ThemedView type="backgroundElement" style={styles.row}>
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
      {children}
    </ThemedView>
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
        type="small"
        style={[primary && styles.primaryText, destructive && styles.destructiveText]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  personArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  avatar: {
    height: 30,
    overflow: 'hidden',
  },
  person: {
    flex: 1,
  },
  button: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  primaryButton: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
  destructiveButton: {
    borderColor: '#DC2626',
  },
  destructiveText: {
    color: '#DC2626',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
