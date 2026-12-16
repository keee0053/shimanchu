import { type Href, router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Group } from '@/domain/entities/group';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * グループの切り替え（シート）。参加しているグループを参加が新しい順に並べ、選ぶとホームでそのグループの島を開く
 */
export default function GroupSwitcherSheet() {
  const myUserId = useAuthStore((s) => s.userId);
  const { groups, group: currentGroup, openGroup } = useCurrentGroup();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (group: Group) => {
    openGroup(group.id);
    router.back();
  };

  const openProfile = () => {
    if (!myUserId) return;
    router.replace({ pathname: '/users/[userId]', params: { userId: myUserId } });
  };

  const openSettings = () => {
    router.replace('/me');
  };

  const openGroupAdd = (tab: 'create' | 'invitations') => {
    setMenuOpen(false);
    // シートをモーダルに置き換える（閉じてから開くと、閉じる途中で開けないことがある）
    router.replace(`/group-add?tab=${tab}` as Href);
  };

  const renderGroups = () => {
    // 読み込めなかったときは上のメッセージだけを出す
    if (groups.data === undefined && groups.isError) return null;
    // 一覧と、最後に開いたグループの読み込みが終わるまでは選べないようにする
    // （先に選ぶと、あとから読み込んだ値で上書きされるため）
    if (groups.isPending || currentGroup === undefined) {
      return <ActivityIndicator style={styles.message} color={PROFILE_UI_COLORS.accent} />;
    }
    if (groups.data.length === 0) {
      return <ThemedText style={styles.emptyText}>まだグループに参加していません。</ThemedText>;
    }
    return (
      <View style={styles.list}>
        {groups.data.map((group) => {
          const selected = group.id === currentGroup?.id;
          const dotCount = Math.min(Math.max(group.memberCount, 1), 4);
          return (
            <Pressable
              key={group.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${group.name}、${group.memberCount}人${selected ? '、表示中' : ''}`}
              onPress={() => handleSelect(group)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.groupIcon} />

              <View style={styles.cardBody}>
                <View style={styles.nameRow}>
                  <ThemedText numberOfLines={1} style={styles.name}>
                    {group.name}
                  </ThemedText>
                  {selected && <View style={styles.activeDot} />}
                </View>

                <View style={styles.memberRow}>
                  <View style={styles.avatarDots}>
                    {Array.from({ length: dotCount }, (_, index) => (
                      <View key={index} style={styles.avatarDot} />
                    ))}
                  </View>
                  <ThemedText style={styles.memberCount}>{group.memberCount}人</ThemedText>
                </View>
              </View>

              <ChevronIcon color={PROFILE_UI_COLORS.accent} />
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    // シート（formSheet）では、ScrollView をシートの中身のいちばん外側に置く
    // （View の中に入れると、シートの左上に貼り付いてほかの要素と重なる）
    <>
      <Stack.Screen options={{ contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface } }} />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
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

        {groups.isError && (
          // 前に読み込めた一覧があるときは、知らせたうえでその一覧を出す
          <View style={styles.message}>
            <ThemedText style={styles.emptyText}>
              {groups.data === undefined
                ? 'グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。'
                : '最新のグループを読み込めませんでした。通信状況を確認して、もう一度お試しください。'}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => void groups.refetch()}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <ThemedText style={styles.retryText}>もう一度読み込む</ThemedText>
            </Pressable>
          </View>
        )}

        {renderGroups()}

        <View style={styles.fabRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="島を追加"
            hitSlop={Spacing.two}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.fabButton, pressed && styles.pressed]}
          >
            <PlusIcon color={PROFILE_UI_COLORS.text} />
          </Pressable>
        </View>
      </ScrollView>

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
    </>
  );
}

function PersonIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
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
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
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

function ChevronIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6l6 6-6 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PlusIcon({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.two,
  },
  iconButton: {
    padding: Spacing.one,
  },
  message: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  emptyText: {
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  retryText: {
    color: PROFILE_UI_COLORS.accent,
    fontWeight: '700',
    textAlign: 'center',
  },
  list: {
    gap: Spacing.three + 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: PROFILE_UI_COLORS.field,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 24,
  },
  groupIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  cardBody: {
    flex: 1,
    gap: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
    flexShrink: 1,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  avatarDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  avatarDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  memberCount: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  fabRow: {
    marginTop: 'auto',
    paddingTop: Spacing.five,
    alignItems: 'flex-end',
  },
  fabButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(251, 235, 208, 0.55)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  menuCard: {
    width: 200,
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 20,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  menuItem: {
    paddingVertical: Spacing.two + 2,
  },
  menuItemText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
