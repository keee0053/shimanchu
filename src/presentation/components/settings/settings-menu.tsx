import { type Href, router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { ChevronRightIcon } from '@/presentation/components/ui/cream-icons';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export function SettingsLinkRow({
  href,
  title,
  isLast = false,
}: {
  href: Href;
  title: string;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, isLast && styles.lastRow, pressed && styles.pressed]}
    >
      <ThemedText style={styles.rowText}>{title}</ThemedText>
      <ChevronRightIcon />
    </Pressable>
  );
}

export function SettingsButtonRow({
  title,
  onPress,
  isLast = false,
}: {
  title: string;
  onPress: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, isLast && styles.lastRow, pressed && styles.pressed]}
    >
      <ThemedText style={styles.rowText}>{title}</ThemedText>
      <ChevronRightIcon />
    </Pressable>
  );
}

export function SettingsActionRow({
  title,
  onPress,
  disabled,
  destructive = false,
  isLast = false,
}: {
  title: string;
  onPress: () => void;
  disabled: boolean;
  destructive?: boolean;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isLast && styles.lastRow,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <ThemedText style={[styles.rowText, destructive && styles.destructiveText]}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
    paddingHorizontal: Spacing.one,
  },
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 18,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(92, 84, 75, 0.16)',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  rowText: {
    fontSize: 15,
    lineHeight: 21,
    color: PROFILE_UI_COLORS.text,
    fontWeight: '500',
  },
  destructiveText: {
    color: PROFILE_UI_COLORS.error,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.72,
  },
});
