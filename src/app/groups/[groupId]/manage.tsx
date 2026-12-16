import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { GroupMemberList } from '@/presentation/components/group/group-member-list';
import { GroupNameForm } from '@/presentation/components/group/group-name-form';
import { InviteCandidates } from '@/presentation/components/group/invite-candidates';
import { LeaveGroupButton } from '@/presentation/components/group/leave-group-button';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { useGroupMembers, useMyGroups } from '@/presentation/queries/groups';
import {
  usePresenceSettings,
  useUpdateShareWithNonFriends,
} from '@/presentation/queries/presence-settings';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * グループ管理（#27・#28）。
 * アイコン・チーム名編集・メンバー一覧・招待コード/リンク・友達招待・プライバシー・退出をまとめる
 */
export default function GroupManageScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const myUserId = useAuthStore((s) => s.userId);
  const groups = useMyGroups();
  const members = useGroupMembers(groupId);
  const presenceSettings = usePresenceSettings();
  const updateShareWithNonFriends = useUpdateShareWithNonFriends();
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const [showInviteCandidates, setShowInviteCandidates] = useState(false);

  const header = (
    <Stack.Screen
      options={{
        title: 'グループ管理',
        headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        headerShadowVisible: false,
        headerTintColor: PROFILE_UI_COLORS.text,
        headerTitleStyle: { color: PROFILE_UI_COLORS.text },
      }}
    />
  );

  if (groups.isError || members.isError) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <Text style={styles.stateText}>
          グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void Promise.all([groups.refetch(), members.refetch()])}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryButtonText}>もう一度読み込む</Text>
        </Pressable>
      </View>
    );
  }

  if (!groups.data || !members.data) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <ActivityIndicator size="large" color={PROFILE_UI_COLORS.accent} />
      </View>
    );
  }

  const group = groups.data.find((g) => g.id === groupId);
  if (!group) {
    return (
      <View style={styles.stateContainer}>
        {header}
        <Text style={styles.stateText}>このグループには参加していません。</Text>
      </View>
    );
  }

  const isOwner = members.data.some(
    (member) => member.userId === myUserId && member.role === 'owner',
  );
  const shareEnabled = presenceSettings.data?.shareWithNonFriends === true;

  const handleToggleLocation = () => {
    if (updateShareWithNonFriends.isPending || !presenceSettings.data) return;
    updateShareWithNonFriends.mutate(!shareEnabled);
  };

  return (
    <View style={styles.container}>
      {header}
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* グループアイコン（差し替え機能は保留中のためプレースホルダー表示） */}
          <View style={styles.iconSection}>
            <View style={styles.groupIconBox}>
              {isOwner && (
                <View style={styles.iconEditBadge}>
                  <PencilSmallIcon />
                </View>
              )}
            </View>
          </View>

          {/* チーム名 */}
          {isOwner ? (
            <GroupNameForm groupId={groupId} name={group.name} />
          ) : (
            <View style={styles.readonlyNamePill}>
              <Text numberOfLines={1} style={styles.readonlyNameText}>
                {group.name}
              </Text>
            </View>
          )}

          {/* メンバー */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>メンバー</Text>
              <Text style={styles.sectionCount}>{members.data.length}人</Text>
            </View>
            <GroupMemberList
              groupId={groupId}
              members={members.data}
              myUserId={myUserId ?? null}
              isOwner={isOwner}
            />
          </View>

          {/* 招待リンク・コード */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>招待リンク・コード</Text>
            <View style={styles.inviteCard}>
              <View style={styles.copyFieldBlock}>
                <Text style={styles.fieldLabel}>招待コード</Text>
                <View style={styles.copyRow}>
                  <View style={styles.whiteInput}>
                    <Text style={styles.placeholderText}>準備中</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="招待コードをコピー"
                    onPress={() => setCopyNote('招待コード・リンク機能は準備中です。')}
                    style={({ pressed }) => [styles.copyButton, pressed && styles.pressed]}
                  >
                    <CopyIcon />
                  </Pressable>
                </View>
              </View>

              <View style={styles.copyFieldBlock}>
                <Text style={styles.fieldLabel}>招待リンク</Text>
                <View style={styles.copyRow}>
                  <View style={styles.whiteInput}>
                    <Text style={styles.placeholderText}>準備中</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="招待リンクをコピー"
                    onPress={() => setCopyNote('招待コード・リンク機能は準備中です。')}
                    style={({ pressed }) => [styles.copyButton, pressed && styles.pressed]}
                  >
                    <CopyIcon />
                  </Pressable>
                </View>
              </View>

              {copyNote && <Text style={styles.copyNote}>{copyNote}</Text>}
            </View>

            {/* アプリ内招待（友達・友達の友達） */}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showInviteCandidates }}
              onPress={() => setShowInviteCandidates((prev) => !prev)}
              style={({ pressed }) => [styles.inviteToggle, pressed && styles.pressed]}
            >
              <Text style={styles.inviteToggleText}>
                友達から招待する {showInviteCandidates ? '▲' : '▼'}
              </Text>
            </Pressable>
            {showInviteCandidates && <InviteCandidates groupId={groupId} />}
          </View>

          {/* プライバシー */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>プライバシー</Text>
            <View style={styles.privacyRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/settings/presence')}
                style={({ pressed }) => [styles.privacyLeft, pressed && styles.pressed]}
              >
                <PaperPlaneIcon />
                <Text style={styles.privacyLabel}>位置情報</Text>
              </Pressable>
              <CreamSwitch
                value={shareEnabled}
                disabled={updateShareWithNonFriends.isPending || !presenceSettings.data}
                onToggle={handleToggleLocation}
              />
            </View>
          </View>

          {/* グループから退出 */}
          <View style={styles.leaveSection}>
            <LeaveGroupButton
              groupId={groupId}
              groupName={group.name}
              isOwner={isOwner}
              memberCount={members.data.length}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function CreamSwitch({
  value,
  disabled,
  onToggle,
}: {
  value: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="位置情報の共有"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.switchTrack,
        disabled && styles.switchDisabled,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.switchThumb, value ? styles.switchThumbOn : styles.switchThumbOff]} />
    </Pressable>
  );
}

function PencilSmallIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16.862 3.487a2.121 2.121 0 1 1 3 3L7.5 18.85 3 20l1.15-4.5L16.862 3.487Z"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CopyIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect
        x="9"
        y="9"
        width="11"
        height="11"
        rx="2"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={1.8}
      />
      <Path
        d="M5 15H4C3.45 15 3 14.55 3 14V4C3 3.45 3.45 3 4 3H14C14.55 3 15 3.45 15 4V5"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PaperPlaneIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21 3L10 14M21 3L14 21L10 14L3 10L21 3Z"
        stroke={PROFILE_UI_COLORS.text}
        strokeWidth={1.8}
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
  stateContainer: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  stateText: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 999,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.onAccent,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 24,
  },
  iconSection: {
    alignItems: 'center',
    paddingTop: 4,
  },
  groupIconBox: {
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: PROFILE_UI_COLORS.field,
    position: 'relative',
  },
  iconEditBadge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readonlyNamePill: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  readonlyNameText: {
    fontSize: 15,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  sectionCount: {
    fontSize: 14,
    color: PROFILE_UI_COLORS.text,
  },
  inviteCard: {
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  copyFieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.text,
  },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  whiteInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  placeholderText: {
    fontSize: 13,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  copyButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyNote: {
    fontSize: 12,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  inviteToggle: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  inviteToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.accentMutedText,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PROFILE_UI_COLORS.field,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  privacyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  privacyLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: PROFILE_UI_COLORS.text,
  },
  switchTrack: {
    width: 48,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  switchThumbOff: {
    alignSelf: 'flex-start',
    backgroundColor: '#D4C5AE',
  },
  switchDisabled: {
    opacity: 0.5,
  },
  leaveSection: {
    paddingTop: 4,
  },
  pressed: {
    opacity: 0.75,
  },
});
