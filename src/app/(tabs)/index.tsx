import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Group, GroupMember } from '@/domain/entities/group';
import type { IslandType } from '@/domain/entities/island';
import { shouldPromptNonFriendPresence } from '@/domain/services/presence-settings';
import { FocusedIsland } from '@/presentation/components/island/focused-island';
import { GroupIslandScene } from '@/presentation/components/island/group-island-scene';
import { MemberList } from '@/presentation/components/island/member-list';
import { StateMessage } from '@/presentation/components/state-message';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';
import { useGroupIsland } from '@/presentation/hooks/use-group-island';
import { useIslandRealtime } from '@/presentation/hooks/use-island-realtime';
import { usePresenceSettings } from '@/presentation/queries/presence-settings';
import { useAuthStore } from '@/presentation/stores/auth-store';

// スワイプなどで未選択のまま閉じても同じログインセッション中は繰り返し出さない
const promptedAuthGenerations = new Set<number>();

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
    return (
      <StateMessage
        message="まだグループに参加していません。グループを作るか、届いている招待から参加しましょう。"
        action={{ label: 'グループを追加', onPress: () => router.push('/group-add') }}
      />
    );
  }

  // グループを切り替えたら、前のグループの表示の状態を残さない
  return <GroupIslandHome key={group.id} group={group} />;
}

/** 開いているグループの島（#32） */
function GroupIslandHome({ group }: { group: Group }) {
  const { members, myUserId, membersByIsland } = useGroupIsland(group.id);
  const isFocused = useIsFocused();
  useIslandRealtime(group.id, isFocused);
  const authGeneration = useAuthStore((s) => s.generation);
  const presenceSettings = usePresenceSettings();
  // 大きく表示している島。null のときは全体を表示する
  const [focusedIsland, setFocusedIsland] = useState<IslandType | null>(null);
  const [showsMembers, setShowsMembers] = useState(false);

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

  const openPreview = (member: GroupMember) =>
    router.push({ pathname: '/users/[userId]/preview', params: { userId: member.userId } });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.container}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${group.name}、グループを切り替える`}
            onPress={() => router.push('/group-switcher')}
            style={({ pressed }) => [styles.groupName, pressed && styles.pressed]}
          >
            <ThemedText type="subtitle" numberOfLines={1} style={styles.groupNameText}>
              {group.name}
            </ThemedText>
            <ThemedText themeColor="textSecondary">▼</ThemedText>
          </Pressable>
        </View>
        {/* 開発ビルドでは右上に開発用メニューのボタンが重なるので、操作は左に寄せる */}
        <View style={styles.actions}>
          <HeaderButton
            label={showsMembers ? 'メンバーを閉じる' : 'メンバー'}
            selected={showsMembers}
            onPress={() => setShowsMembers((shows) => !shows)}
          />
          <HeaderButton
            label="招待する"
            // 招待は、グループ管理（#28）の中で行う（#27）
            onPress={() =>
              router.push({ pathname: '/groups/[groupId]/manage', params: { groupId: group.id } })
            }
          />
        </View>

        <ScrollView
          // タブバーに隠れないよう、下に余白を足す
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          {members.isError && members.data && (
            // 前に読み込めたメンバーで島は出したまま、読み直せなかったことを知らせる
            <View style={styles.notice}>
              <ThemedText type="small" themeColor="textSecondary">
                最新のメンバーを読み込めませんでした。通信状況を確認して、もう一度お試しください。
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                onPress={() => void members.refetch()}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
              </Pressable>
            </View>
          )}

          {membersByIsland && focusedIsland ? (
            <FocusedIsland
              type={focusedIsland}
              members={membersByIsland[focusedIsland]}
              myUserId={myUserId}
              onPressMember={openPreview}
              onClose={() => setFocusedIsland(null)}
            />
          ) : membersByIsland ? (
            <GroupIslandScene
              membersByIsland={membersByIsland}
              myUserId={myUserId}
              onPressMember={openPreview}
              onPressIsland={setFocusedIsland}
            />
          ) : members.isError ? (
            <View style={styles.message}>
              <ThemedText themeColor="textSecondary">
                メンバーを読み込めませんでした。通信状況を確認して、もう一度お試しください。
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                onPress={() => void members.refetch()}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <ThemedText type="linkPrimary">もう一度読み込む</ThemedText>
              </Pressable>
            </View>
          ) : (
            <ActivityIndicator style={styles.message} />
          )}

          {showsMembers && members.data && (
            <MemberList members={members.data} myUserId={myUserId} onPressMember={openPreview} />
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function HeaderButton({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <ThemedView
        type={selected ? 'backgroundSelected' : 'backgroundElement'}
        style={styles.headerButton}
      >
        <ThemedText type="small">{label}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  groupName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  groupNameText: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
  },
  headerButton: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  content: {
    gap: Spacing.four,
    paddingBottom: Spacing.four,
  },
  message: {
    gap: Spacing.two,
    padding: Spacing.four,
  },
  notice: {
    paddingHorizontal: Spacing.four,
  },
  pressed: {
    opacity: 0.7,
  },
});
