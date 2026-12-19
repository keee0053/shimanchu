import { type Href, router, Stack } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { GROUP_RULES, type Group } from '@/domain/entities/group';
import { GroupIcon } from '@/presentation/components/group/group-icon';
import { PersonAvatarCircle } from '@/presentation/components/profile/person-avatar-circle';
import { ThemedText } from '@/presentation/components/themed-text';
import { CountBadge } from '@/presentation/components/ui/count-badge';
import {
  ChevronRightIcon,
  GearIcon,
  PersonIcon,
  PlusIcon,
} from '@/presentation/components/ui/cream-icons';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useReceivedInvitations } from '@/presentation/queries/group-invitations';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * グループの切り替え（シート）。参加しているグループを参加が新しい順に並べ、選ぶとホームでそのグループの島を開く
 */
export default function GroupSwitcherSheet() {
  const myUserId = useAuthStore((s) => s.userId);
  const { groups, group: currentGroup, openGroup } = useCurrentGroup();
  const invitations = useReceivedInvitations();
  const invitationCount = invitations.data?.length ?? 0;
  const [menuOpen, setMenuOpen] = useState(false);
  // 引っ張って更新したときだけくるくるを出す（開いたときの読み直しでは出さない）
  const [refreshing, setRefreshing] = useState(false);

  // コードで送った参加申請の承認や新しく届いた招待は通知がないので、引っ張って読み直せるようにする（#186・#212）
  const handleRefresh = () => {
    setRefreshing(true);
    void Promise.all([groups.refetch(), invitations.refetch()]).finally(() => setRefreshing(false));
  };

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
    if (groups.data === undefined && groups.isError) return null;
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
          // 読み直しに失敗している間は、外されたグループのメンバーの顔を出し続けないよう、顔を出さない
          const memberPreviews = groups.isError ? [] : group.memberPreviews;
          // 顔が読み直しの前で足りないとき（作成・参加した直後）は、人数分の丸で埋める
          const placeholderCount = Math.max(
            Math.min(Math.max(group.memberCount, 1), GROUP_RULES.MEMBER_PREVIEW_COUNT) -
              memberPreviews.length,
            0,
          );
          return (
            <Pressable
              key={group.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${group.name}、${group.memberCount}人${selected ? '、表示中' : ''}`}
              onPress={() => handleSelect(group)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <GroupIcon
                iconPath={group.iconPath}
                size={52}
                borderRadius={14}
                backgroundColor="#FFFFFF"
              />

              <View style={styles.cardBody}>
                <View style={styles.nameRow}>
                  <ThemedText numberOfLines={1} style={styles.name}>
                    {group.name}
                  </ThemedText>
                  {selected && <View style={styles.activeDot} />}
                </View>

                <View style={styles.memberRow}>
                  <View style={styles.avatarDots}>
                    {memberPreviews.map((member) => (
                      <PersonAvatarCircle
                        key={member.userId}
                        displayName={member.displayName}
                        avatarConfig={member.avatarConfig}
                        imagePath={member.imagePath}
                        size={AVATAR_DOT_SIZE}
                        backgroundColor="#FFFFFF"
                      />
                    ))}
                    {Array.from({ length: placeholderCount }, (_, index) => (
                      <View key={index} style={styles.avatarDot} />
                    ))}
                  </View>
                  <ThemedText style={styles.memberCount}>{group.memberCount}人</ThemedText>
                </View>
              </View>

              <ChevronRightIcon size={20} color={PROFILE_UI_COLORS.accent} strokeWidth={2.2} />
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    // シート（formSheet）では、ScrollView をシートの中身のいちばん外側に置く
    <>
      <Stack.Screen options={{ contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface } }} />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={PROFILE_UI_COLORS.accent}
          />
        }
      >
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
            accessibilityLabel={
              invitationCount > 0 ? `島を追加、届いている招待${invitationCount}件` : '島を追加'
            }
            hitSlop={Spacing.two}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.fabButton, pressed && styles.pressed]}
          >
            <PlusIcon color={PROFILE_UI_COLORS.text} />
            <CountBadge count={invitationCount} style={styles.fabBadge} />
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <View style={styles.modalOverlay}>
          {/* 背景の閉じる操作とメニューカードを兄弟配置にし、VoiceOver で各項目を選べるようにする */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="メニューを閉じる"
            style={[StyleSheet.absoluteFill, styles.backdrop]}
            onPress={() => setMenuOpen(false)}
          />
          <View style={styles.menuCard}>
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
              <ThemedText style={styles.menuItemText}>
                {invitationCount > 0
                  ? `コード・招待で参加（${invitationCount}件）`
                  : 'コード・招待で参加'}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

/** メンバーの顔の丸の直径 */
const AVATAR_DOT_SIZE = 20;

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
    color: PROFILE_UI_COLORS.accentMutedText,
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
    width: AVATAR_DOT_SIZE,
    height: AVATAR_DOT_SIZE,
    borderRadius: AVATAR_DOT_SIZE / 2,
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
  fabBadge: {
    top: 2,
    right: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
  },
  backdrop: {
    backgroundColor: 'rgba(251, 235, 208, 0.55)',
  },
  menuCard: {
    minWidth: 236,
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
