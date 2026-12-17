import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { resolveNonFriendVisibility } from '@/domain/services/presence-settings';
import { AvatarPixelCanvas } from '@/presentation/components/avatar/avatar-pixel-canvas';
import { ThemedText } from '@/presentation/components/themed-text';
import { CreamToggleSwitch } from '@/presentation/components/ui/cream-toggle-switch';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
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
  { label: '共有中', value: true },
  { label: '非公開', value: false },
];

/** 位置情報の共有設定画面（友達ごと・友達ではないメンバー全体・1人ずつの上書き） */
export default function PresenceSettingsScreen() {
  const settings = usePresenceSettings();
  const updateFriendSharePresence = useUpdateFriendSharePresence();
  const updateShareWithNonFriends = useUpdateShareWithNonFriends();
  const updateNonFriendOverride = useUpdateNonFriendOverride();

  const [pendingFriendIds, setPendingFriendIds] = useState<string[]>([]);
  const [pendingMemberIds, setPendingMemberIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const header = (
    <Stack.Screen
      options={{
        title: '位置情報の共有',
        headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        headerShadowVisible: false,
        headerTintColor: PROFILE_UI_COLORS.text,
        headerTitleStyle: { color: PROFILE_UI_COLORS.text },
      }}
    />
  );

  if (settings.isError && settings.data === undefined) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ThemedText style={styles.stateMessage}>
          公開設定を読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => void settings.refetch()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <ThemedText style={styles.retryButtonText}>もう一度読み込む</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (settings.data === undefined) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ActivityIndicator size="large" color={PROFILE_UI_COLORS.accent} />
      </View>
    );
  }

  const { friends, shareWithNonFriends, nonFriendMembers } = settings.data;

  const handleToggleFriend = async (friendId: string, sharePresence: boolean) => {
    if (pendingFriendIds.includes(friendId)) return;
    setErrorMessage(null);
    setPendingFriendIds((ids) => [...ids, friendId]);
    try {
      await updateFriendSharePresence.mutateAsync({ friendId, sharePresence });
    } catch {
      setErrorMessage('友達への公開設定を更新できませんでした。もう一度お試しください。');
    } finally {
      setPendingFriendIds((ids) => ids.filter((id) => id !== friendId));
    }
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

  const handleSelectMemberOverride = async (targetUserId: string, visible: boolean | null) => {
    if (pendingMemberIds.includes(targetUserId)) return;
    setErrorMessage(null);
    setPendingMemberIds((ids) => [...ids, targetUserId]);
    try {
      await updateNonFriendOverride.mutateAsync({ targetUserId, visible });
    } catch {
      setErrorMessage('個別の設定を更新できませんでした。もう一度お試しください。');
    } finally {
      setPendingMemberIds((ids) => ids.filter((id) => id !== targetUserId));
    }
  };

  const isGlobalNonFriendShared = shareWithNonFriends === true;

  return (
    <View style={styles.container}>
      {header}
      <SafeAreaView edges={['bottom']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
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

          {/* 友達への共有カード */}
          <View style={styles.card}>
            {friends.length === 0 ? (
              <ThemedText style={styles.emptyText}>まだ友達がいません。</ThemedText>
            ) : (
              friends.map((friend, index) => {
                const isUpdating = pendingFriendIds.includes(friend.userId);
                return (
                  <View key={friend.userId}>
                    {index > 0 && <View style={styles.divider} />}
                    <View style={styles.row}>
                      <View style={styles.iconSquare}>
                        <AvatarPixelCanvas config={friend.avatarConfig} mode="standing" size={26} />
                      </View>
                      <View style={styles.personText}>
                        <ThemedText style={styles.rowTitle} numberOfLines={1}>
                          {friend.displayName}
                        </ThemedText>
                        <ThemedText style={styles.rowSubtitle}>
                          {friend.sharePresence ? '位置情報を共有中' : '位置情報は非公開'}
                        </ThemedText>
                      </View>
                      <CreamToggleSwitch
                        accessibilityLabel={`${friend.displayName}に位置情報を共有`}
                        value={friend.sharePresence}
                        disabled={isUpdating}
                        onValueChange={(value) => void handleToggleFriend(friend.userId, value)}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* 友達ではないメンバー（全体・個別）カード */}
          <View style={styles.card}>
            <View style={styles.memberSection}>
              <View style={styles.row}>
                <View style={styles.iconSquare}>
                  <ThemedText style={styles.iconSquareLabel}>全員</ThemedText>
                </View>
                <View style={styles.personText}>
                  <ThemedText style={styles.rowTitle}>友達ではないメンバー</ThemedText>
                  <ThemedText style={styles.rowSubtitle}>
                    {shareWithNonFriends === null
                      ? '未設定（現在は非公開）'
                      : isGlobalNonFriendShared
                        ? '位置情報を共有中'
                        : '位置情報は非公開'}
                  </ThemedText>
                </View>
                {shareWithNonFriends !== null && (
                  <CreamToggleSwitch
                    accessibilityLabel="友達ではないメンバーに位置情報を共有"
                    value={isGlobalNonFriendShared}
                    disabled={updateShareWithNonFriends.isPending}
                    onValueChange={handleSelectGlobalNonFriend}
                  />
                )}
              </View>

              {shareWithNonFriends === null && (
                <View style={styles.segmentedRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="友達ではないメンバーに位置情報を共有する"
                    accessibilityState={{ disabled: updateShareWithNonFriends.isPending }}
                    disabled={updateShareWithNonFriends.isPending}
                    onPress={() => handleSelectGlobalNonFriend(true)}
                    style={({ pressed }) => [
                      styles.segmentButton,
                      updateShareWithNonFriends.isPending && styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <ThemedText style={styles.segmentText}>共有する</ThemedText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="友達ではないメンバーに位置情報を非公開にする"
                    accessibilityState={{ disabled: updateShareWithNonFriends.isPending }}
                    disabled={updateShareWithNonFriends.isPending}
                    onPress={() => handleSelectGlobalNonFriend(false)}
                    style={({ pressed }) => [
                      styles.segmentButton,
                      updateShareWithNonFriends.isPending && styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <ThemedText style={styles.segmentText}>非公開にする</ThemedText>
                  </Pressable>
                </View>
              )}
            </View>

            {nonFriendMembers.map((member) => {
              const isUpdating = pendingMemberIds.includes(member.userId);
              const effectiveVisible = resolveNonFriendVisibility(
                shareWithNonFriends,
                member.overrideVisible,
              );

              return (
                <View key={member.userId}>
                  <View style={styles.divider} />
                  <View style={styles.memberSection}>
                    <View style={styles.row}>
                      <View style={styles.iconSquare}>
                        <AvatarPixelCanvas config={member.avatarConfig} mode="standing" size={26} />
                      </View>
                      <View style={styles.personText}>
                        <ThemedText style={styles.rowTitle} numberOfLines={1}>
                          {member.displayName}
                        </ThemedText>
                        <ThemedText style={styles.rowSubtitle}>
                          {effectiveVisible ? '位置情報を共有中' : '位置情報は非公開'}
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
                              void handleSelectMemberOverride(member.userId, option.value)
                            }
                            style={({ pressed }) => [
                              styles.segmentButton,
                              selected && styles.segmentButtonSelected,
                              pressed && styles.pressed,
                            ]}
                          >
                            <ThemedText
                              style={[styles.segmentText, selected && styles.segmentTextSelected]}
                            >
                              {option.label}
                            </ThemedText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  stateContainer: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  stateMessage: {
    textAlign: 'center',
    color: PROFILE_UI_COLORS.text,
  },
  retryButton: {
    backgroundColor: PROFILE_UI_COLORS.primary,
    paddingVertical: Spacing.two + 4,
    paddingHorizontal: Spacing.four,
    borderRadius: 999,
  },
  retryButtonText: {
    color: PROFILE_UI_COLORS.onPrimary,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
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
  card: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 24,
    paddingHorizontal: Spacing.three + 4,
    paddingVertical: Spacing.three,
  },
  emptyText: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.textSecondary,
    paddingVertical: Spacing.two,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(92, 84, 75, 0.45)',
    marginVertical: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconSquare: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconSquareLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  personText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  rowSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  memberSection: {
    gap: Spacing.two + 2,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  segmentButtonSelected: {
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  segmentTextSelected: {
    color: PROFILE_UI_COLORS.onAccent,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
