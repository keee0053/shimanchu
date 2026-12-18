import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Group, GroupMember } from '@/domain/entities/group';
import { ISLAND_TYPES, type IslandType } from '@/domain/entities/island';
import { shouldPromptNonFriendPresence } from '@/domain/services/presence-settings';
import { EmptyIslandHome } from '@/presentation/components/island/empty-island-home';
import { GroupIslandScene } from '@/presentation/components/island/group-island-scene';
import {
  ChevronIcon,
  MapPinOutlineIcon,
  UserPlusOutlineIcon,
} from '@/presentation/components/island/island-illustration';
import { CountBadge } from '@/presentation/components/ui/count-badge';
import { IslandMembersCard } from '@/presentation/components/island/island-members-card';
import { OceanBackdrop } from '@/presentation/components/island/ocean-backdrop';
import { StateMessage } from '@/presentation/components/state-message';
import { OCEAN_UI_COLORS } from '@/presentation/constants/group-island';
import { ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { BottomTabInset } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useGroupIsland } from '@/presentation/hooks/use-group-island';
import { useReceivedInvitationCount } from '@/presentation/hooks/use-received-invitation-count';
import { useIslandRealtime } from '@/presentation/hooks/use-island-realtime';
import { usePendingJoinRequests } from '@/presentation/queries/group-join-requests';
import { usePresenceSettings } from '@/presentation/queries/presence-settings';
import { useAuthStore } from '@/presentation/stores/auth-store';
import { usePresenceEvaluationStore } from '@/presentation/stores/presence-evaluation-store';

// スワイプなどで未選択のまま閉じても同じログインセッション中は繰り返し出さない
const promptedAuthGenerations = new Set<number>();

// 下部ピルをタブバーのすぐ上に置くための余白。Android の NativeTabs は画面にタブバー分の
// 下部インセットを自動で入れるので、足すのは iOS だけ（足すと二重になる）
const TAB_BAR_OFFSET = Platform.OS === 'ios' ? BottomTabInset : 0;

export default function HomeScreen() {
  const { groups, group } = useCurrentGroup();

  // 一覧を読み直せなかっただけ（前に読み込めた一覧がある）ときは、その一覧のままグループを出す
  if (groups.isError && groups.data === undefined) {
    return (
      <StateMessage
        message="グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{ label: 'もう一度読み込む', onPress: () => void groups.refetch() }}
      />
    );
  }

  if (group === undefined) {
    return <StateMessage />;
  }

  if (group === null) {
    return <EmptyIslandHome />;
  }

  // グループを切り替えたら、前のグループの表示の状態を残さない
  return <GroupIslandHome key={group.id} group={group} />;
}

/** 開いているグループの島（#32） */
function GroupIslandHome({ group }: { group: Group }) {
  const { members, myUserId, membersByIsland } = useGroupIsland(group.id);
  const latestEvaluation = usePresenceEvaluationStore((s) => s.latestEvaluation);
  const isFocused = useIsFocused();
  useIslandRealtime(group.id, isFocused);
  const authGeneration = useAuthStore((s) => s.generation);
  const presenceSettings = usePresenceSettings();
  // カードで人の一覧を出している島。null のときはカードを出さない
  const [focusedIsland, setFocusedIsland] = useState<IslandType | null>(null);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const joinRequests = usePendingJoinRequests(group.id);
  const joinRequestCount = joinRequests.data?.length ?? 0;
  const refetchJoinRequests = joinRequests.refetch;

  const invitationCount = useReceivedInvitationCount();

  // タブは離れても画面が残り、スクロール位置も残る。ホームに来たときは一番上から見せる
  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  // 参加申請はプッシュ通知がないので、ホームに来るたびに件数を読み直す（#186）。
  // 開いた直後は最初の読み込みの途中なので、それを取り消して読み直さないよう cancelRefetch: false にする
  useFocusEffect(
    useCallback(() => {
      void refetchJoinRequests({ cancelRefetch: false });
    }, [refetchJoinRequests]),
  );

  useEffect(() => {
    if (
      !isFocused ||
      !myUserId ||
      !members.data ||
      !presenceSettings.data ||
      promptedAuthGenerations.has(authGeneration)
    ) {
      return;
    }

    if (
      shouldPromptNonFriendPresence({
        myUserId,
        shareWithNonFriends: presenceSettings.data.shareWithNonFriends,
        groupMemberIds: members.data.map((member) => member.userId),
        friendIds: presenceSettings.data.friends.map((friend) => friend.userId),
      })
    ) {
      promptedAuthGenerations.add(authGeneration);
      router.push('/presence-prompt');
    }
  }, [authGeneration, isFocused, members.data, myUserId, presenceSettings.data]);

  const myIsland = useMemo<IslandType | null>(() => {
    if (membersByIsland && myUserId) {
      for (const type of ISLAND_TYPES) {
        if (membersByIsland[type].some((member) => member.userId === myUserId)) {
          return type;
        }
      }
    }
    return latestEvaluation?.islandType ?? null;
  }, [latestEvaluation?.islandType, membersByIsland, myUserId]);

  const openPreview = (member: GroupMember) =>
    router.push({ pathname: '/users/[userId]/preview', params: { userId: member.userId } });

  const closeCard = useCallback(() => setFocusedIsland(null), []);

  // カードから開くときは、カードを閉じてから移る（戻ってきたときにカードが残らないように）
  const openPreviewFromCard = (member: GroupMember) => {
    setFocusedIsland(null);
    openPreview(member);
  };

  const handlePressCurrentLocation = () => {
    if (myIsland && membersByIsland) {
      setFocusedIsland(myIsland);
      return;
    }
    router.push('/settings/places');
  };

  return (
    <View style={styles.screen}>
      <OceanBackdrop />
      <SafeAreaView edges={['top']} style={styles.container}>
        {/* ヘッダー: 左「< グループ名」ピル / 右「人+」招待・管理アイコン */}
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              invitationCount > 0
                ? `${group.name}、グループを切り替える、届いている招待${invitationCount}件`
                : `${group.name}、グループを切り替える`
            }
            onPress={() => router.push('/group-switcher')}
            style={({ pressed }) => [styles.groupPill, pressed && styles.pressed]}
          >
            <ChevronIcon direction="left" size={16} color={PROFILE_UI_COLORS.text} />
            <Text numberOfLines={1} style={styles.groupNameText}>
              {group.name}
            </Text>
            <CountBadge count={invitationCount} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              joinRequestCount > 0
                ? `メンバー管理・招待、参加申請${joinRequestCount}件`
                : 'メンバー管理・招待'
            }
            onPress={() =>
              router.push({ pathname: '/groups/[groupId]/manage', params: { groupId: group.id } })
            }
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <UserPlusOutlineIcon size={22} color={PROFILE_UI_COLORS.text} />
            {joinRequestCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {joinRequestCount > 99 ? '99+' : joinRequestCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {members.isError && members.data && (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                最新のメンバーを読み込めませんでした。通信状況を確認して、もう一度お試しください。
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void members.refetch()}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text style={styles.retryLink}>もう一度読み込む</Text>
              </Pressable>
            </View>
          )}

          {membersByIsland ? (
            <GroupIslandScene
              membersByIsland={membersByIsland}
              myUserId={myUserId}
              onPressMember={openPreview}
              onPressIsland={setFocusedIsland}
              isFocused={isFocused}
            />
          ) : members.isError ? (
            <View style={styles.message}>
              <Text style={styles.noticeText}>
                メンバーを読み込めませんでした。通信状況を確認して、もう一度お試しください。
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void members.refetch()}
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              >
                <Text style={styles.retryButtonText}>もう一度読み込む</Text>
              </Pressable>
            </View>
          ) : (
            <ActivityIndicator color={OCEAN_UI_COLORS.loader} style={styles.loader} />
          )}
        </ScrollView>

        {/* 下部エリア: 左下「いまの場所」ピル ＋ 右下（いる場合のみ）「漂流中」ピル。
            スクロールしなくても見えるように、ScrollView の外でタブバーのすぐ上に置く */}
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + TAB_BAR_OFFSET }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`いまの場所、${myIsland ? ISLAND_LABELS[myIsland].label : '未取得'}`}
            onPress={handlePressCurrentLocation}
            style={({ pressed }) => [styles.locationPill, pressed && styles.pressed]}
          >
            <Text style={styles.locationCaption}>いまの場所</Text>
            <View style={styles.locationValueRow}>
              <MapPinOutlineIcon size={20} color={PROFILE_UI_COLORS.text} />
              <Text style={styles.locationValue}>
                {myIsland ? ISLAND_LABELS[myIsland].label : '未取得'}
              </Text>
            </View>
          </Pressable>

          {membersByIsland && membersByIsland.drifting.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`漂流中、${membersByIsland.drifting.length}人。詳しく見る`}
              onPress={() => setFocusedIsland('drifting')}
              style={({ pressed }) => [styles.driftingPill, pressed && styles.pressed]}
            >
              <Text style={styles.driftingText}>漂流中 {membersByIsland.drifting.length}人</Text>
              <ChevronIcon direction="right" size={14} color={PROFILE_UI_COLORS.textSecondary} />
            </Pressable>
          )}
        </View>

        {membersByIsland && focusedIsland && (
          <IslandMembersCard
            type={focusedIsland}
            members={membersByIsland[focusedIsland]}
            myUserId={myUserId}
            onPressMember={openPreviewFromCard}
            onClose={closeCard}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: OCEAN_UI_COLORS.top,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 12,
  },
  groupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '76%',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  groupNameText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.text,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: PROFILE_UI_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onPrimary,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 8,
  },
  notice: {
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    gap: 4,
  },
  noticeText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
    lineHeight: 18,
  },
  retryLink: {
    fontSize: 13,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  message: {
    marginHorizontal: 20,
    marginTop: 24,
    gap: 14,
    padding: 20,
    borderRadius: 20,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    alignItems: 'center',
  },
  retryButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 999,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: 700,
    color: PROFILE_UI_COLORS.onAccent,
  },
  loader: {
    marginVertical: 48,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 12,
  },
  locationPill: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 4,
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  locationCaption: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
    paddingLeft: 2,
  },
  locationValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationValue: {
    fontSize: 16,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.text,
  },
  driftingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: '#EBD0A4',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 18,
    shadowColor: OCEAN_UI_COLORS.floatingShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 5,
    elevation: 3,
  },
  driftingText: {
    fontSize: 15,
    fontWeight: 600,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
