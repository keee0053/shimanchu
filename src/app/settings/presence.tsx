import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { resolveNonFriendVisibility } from '@/domain/services/presence-settings';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { StateMessage } from '@/presentation/components/state-message';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import {
  usePresenceSettings,
  useUpdateFriendSharePresence,
  useUpdateNonFriendOverride,
  useUpdateShareWithNonFriends,
} from '@/presentation/queries/presence-settings';

type OverrideOption = {
  label: string;
  value: boolean | null;
};

const OVERRIDE_OPTIONS: OverrideOption[] = [
  { label: '全体に従う', value: null },
  { label: '見せる', value: true },
  { label: '見せない', value: false },
];

const SHARE_OPTIONS: { label: string; value: boolean }[] = [
  { label: '見せる', value: true },
  { label: '見せない', value: false },
];

/** 島の公開設定画面（友達ごと・友達ではないメンバー全体・1人ずつの上書き） */
export default function PresenceSettingsScreen() {
  const settings = usePresenceSettings();
  const updateFriendSharePresence = useUpdateFriendSharePresence();
  const updateShareWithNonFriends = useUpdateShareWithNonFriends();
  const updateNonFriendOverride = useUpdateNonFriendOverride();

  const [pendingFriendIds, setPendingFriendIds] = useState<string[]>([]);
  const [pendingMemberIds, setPendingMemberIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (settings.isError && settings.data === undefined) {
    return (
      <StateMessage
        message="公開設定を読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{ label: 'もう一度読み込む', onPress: () => void settings.refetch() }}
      />
    );
  }

  if (settings.data === undefined) {
    return <StateMessage />;
  }

  const { friends, shareWithNonFriends, nonFriendMembers } = settings.data;

  const handleToggleFriend = (friendId: string, sharePresence: boolean) => {
    if (pendingFriendIds.includes(friendId)) return;
    setErrorMessage(null);
    setPendingFriendIds((ids) => [...ids, friendId]);
    updateFriendSharePresence.mutate(
      { friendId, sharePresence },
      {
        onError: () => {
          setErrorMessage('友達への公開設定を更新できませんでした。もう一度お試しください。');
        },
        onSettled: () => {
          setPendingFriendIds((ids) => ids.filter((id) => id !== friendId));
        },
      },
    );
  };

  const handleSelectGlobalNonFriend = (value: boolean) => {
    if (updateShareWithNonFriends.isPending || shareWithNonFriends === value) return;
    setErrorMessage(null);
    updateShareWithNonFriends.mutate(value, {
      onError: () => {
        setErrorMessage('全体の設定を更新できませんでした。もう一度お試しください。');
      },
    });
  };

  const handleSelectMemberOverride = (targetUserId: string, visible: boolean | null) => {
    if (pendingMemberIds.includes(targetUserId)) return;
    setErrorMessage(null);
    setPendingMemberIds((ids) => [...ids, targetUserId]);
    updateNonFriendOverride.mutate(
      { targetUserId, visible },
      {
        onError: () => {
          setErrorMessage('個別の設定を更新できませんでした。もう一度お試しください。');
        },
        onSettled: () => {
          setPendingMemberIds((ids) => ids.filter((id) => id !== targetUserId));
        },
      },
    );
  };

  const globalStatusText =
    shareWithNonFriends === null
      ? '未設定（見せない）'
      : shareWithNonFriends
        ? '見せる'
        : '見せない';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          {errorMessage && (
            <View style={styles.errorBox}>
              <ThemedText type="small" style={styles.errorText}>
                {errorMessage}
              </ThemedText>
            </View>
          )}

          <ThemedView type="backgroundElement" style={styles.section}>
            <ThemedText type="subtitle">友達ごとの公開設定</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              オフにしても相手には非公開であることが分からず、島の画面に表示されなくなるだけです。移動履歴はオンにし直した後の分だけ見えます。
            </ThemedText>

            {friends.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
                まだ友達がいません。
              </ThemedText>
            ) : (
              <View style={styles.list}>
                {friends.map((friend) => {
                  const isUpdating = pendingFriendIds.includes(friend.userId);
                  return (
                    <View key={friend.userId} style={styles.row}>
                      <View style={styles.personInfo}>
                        <AvatarPixelCanvas config={friend.avatarConfig} mode="standing" size={22} />
                        <View style={styles.personText}>
                          <ThemedText type="smallBold" numberOfLines={1}>
                            {friend.displayName}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {friend.sharePresence ? '見せる' : '見せない'}
                          </ThemedText>
                        </View>
                      </View>
                      <Switch
                        accessibilityLabel={`${friend.displayName}に島を見せる`}
                        value={friend.sharePresence}
                        disabled={isUpdating}
                        onValueChange={(value) => handleToggleFriend(friend.userId, value)}
                      />
                    </View>
                  );
                })}
              </View>
            )}
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle">友達ではないメンバー（全体）</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                現在: {globalStatusText}
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              同じグループにいる友達ではないメンバーに今いる島を見せるかを選びます。未設定の間は見えません。
            </ThemedText>

            <View style={styles.segmentedRow}>
              {SHARE_OPTIONS.map((option) => {
                const selected = shareWithNonFriends === option.value;
                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected,
                      disabled: updateShareWithNonFriends.isPending,
                    }}
                    disabled={updateShareWithNonFriends.isPending}
                    onPress={() => handleSelectGlobalNonFriend(option.value)}
                    style={({ pressed }) => [
                      styles.segmentButton,
                      selected && styles.segmentButtonSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <ThemedText
                      type={selected ? 'smallBold' : 'small'}
                      style={selected ? styles.segmentTextSelected : undefined}
                    >
                      {option.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.section}>
            <ThemedText type="subtitle">友達ではないメンバー（個別上書き）</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              全体の設定とは別に、同じグループにいる相手を1人ずつ見せる・見せないで上書きできます。
            </ThemedText>

            {nonFriendMembers.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
                同じグループにいる友達ではないメンバーはいません。
              </ThemedText>
            ) : (
              <View style={styles.list}>
                {nonFriendMembers.map((member) => {
                  const isUpdating = pendingMemberIds.includes(member.userId);
                  const effectiveVisible = resolveNonFriendVisibility(
                    shareWithNonFriends,
                    member.overrideVisible,
                  );

                  return (
                    <View key={member.userId} style={styles.memberCard}>
                      <View style={styles.personInfo}>
                        <AvatarPixelCanvas config={member.avatarConfig} mode="standing" size={22} />
                        <View style={styles.personText}>
                          <ThemedText type="smallBold" numberOfLines={1}>
                            {member.displayName}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            今の状態: {effectiveVisible ? '見せる' : '見せない'}
                          </ThemedText>
                        </View>
                      </View>

                      <View style={styles.segmentedRow}>
                        {OVERRIDE_OPTIONS.map((option) => {
                          const selected = member.overrideVisible === option.value;
                          return (
                            <Pressable
                              key={option.label}
                              accessibilityRole="button"
                              accessibilityLabel={`${member.displayName}: ${option.label}`}
                              accessibilityState={{ selected, disabled: isUpdating }}
                              disabled={isUpdating}
                              onPress={() =>
                                handleSelectMemberOverride(member.userId, option.value)
                              }
                              style={({ pressed }) => [
                                styles.segmentButton,
                                selected && styles.segmentButtonSelected,
                                pressed && styles.pressed,
                              ]}
                            >
                              <ThemedText
                                type={selected ? 'smallBold' : 'small'}
                                style={selected ? styles.segmentTextSelected : undefined}
                              >
                                {option.label}
                              </ThemedText>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

// TODO(#14): テーマカラーの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.three,
  },
  errorText: {
    color: '#B91C1C',
  },
  section: {
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionHeader: {
    gap: Spacing.one,
  },
  emptyText: {
    paddingTop: Spacing.one,
  },
  list: {
    gap: Spacing.three,
    paddingTop: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  memberCard: {
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128, 128, 128, 0.25)',
  },
  personInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  personText: {
    flex: 1,
    gap: 2,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(128, 128, 128, 0.35)',
  },
  segmentButtonSelected: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  segmentTextSelected: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.75,
  },
});
