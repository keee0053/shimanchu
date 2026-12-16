import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * まだどの島（グループ）にも参加していないときのホーム画面。
 * 「島を追加」を押すと「島を作成」「コードで参加」のメニューを開く
 */
export function EmptyIslandHome() {
  const myUserId = useAuthStore((s) => s.userId);
  const [menuOpen, setMenuOpen] = useState(false);

  const openProfile = () => {
    if (!myUserId) return;
    router.push({ pathname: '/users/[userId]', params: { userId: myUserId } });
  };

  const openSettings = () => {
    router.push('/me');
  };

  const openGroupAdd = (tab: 'create' | 'invitations') => {
    setMenuOpen(false);
    router.push(`/group-add?tab=${tab}` as Href);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        {/* 右上: プロフィール・設定アイコン */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="プロフィール"
            hitSlop={Spacing.two}
            onPress={openProfile}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <PersonIcon color={PROFILE_UI_COLORS.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="設定"
            hitSlop={Spacing.two}
            onPress={openSettings}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <GearIcon color={PROFILE_UI_COLORS.text} />
          </Pressable>
        </View>

        {/* 島を追加ボタン */}
        <View style={styles.body}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="島を追加"
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.addIslandButton, pressed && styles.pressed]}
          >
            <PalmTreeIcon color={PROFILE_UI_COLORS.text} />
            <ThemedText style={styles.addIslandText}>島を追加</ThemedText>
          </Pressable>
        </View>
      </SafeAreaView>

      {/* 「島を追加」押下時のポップアップメニュー */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          accessibilityLabel="メニューを閉じる"
          style={styles.backdrop}
          onPress={() => setMenuOpen(false)}
        >
          <Pressable style={styles.menuCard} onPress={() => undefined}>
            <Pressable
              accessibilityRole="button"
              onPress={() => openGroupAdd('create')}
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
            >
              <ThemedText style={styles.menuItemText}>島を作成</ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => openGroupAdd('invitations')}
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
            >
              <ThemedText style={styles.menuItemText}>コードで参加</ThemedText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function PersonIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={1.8} />
      <Path
        d="M5 20c0-3.314 3.134-6 7-6s7 2.686 7 6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function GearIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.8} />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PalmTreeIcon({ color }: { color: string }) {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21v-9.5M12 11.5c-.5-2.5-2.8-4.5-6-4.5-1.4 0-2.5.4-3 1 1.6.5 3.1 1.7 3.8 3.2M12 11.5c.6-2.5 2.9-4.5 6-4.5 1.4 0 2.5.4 3 1-1.6.5-3.1 1.7-3.8 3.2M12 11.5c-2.2-1.4-4.5-1.1-6.5.5M12 11.5c2.2-1.4 4.5-1.1 6.5.5M10 21h4"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  iconButton: {
    padding: Spacing.one,
  },
  body: {
    paddingHorizontal: Spacing.four + 6,
    paddingTop: Spacing.three,
  },
  addIslandButton: {
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    borderRadius: 16,
    minHeight: 74,
    paddingHorizontal: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  addIslandText: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 18,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(251, 235, 208, 0.72)',
    alignItems: 'center',
    paddingTop: 220,
  },
  menuCard: {
    width: 224,
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 24,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  menuItem: {
    paddingVertical: Spacing.two + 2,
  },
  menuItemText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
