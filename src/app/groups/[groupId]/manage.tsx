import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GroupMemberList } from '@/presentation/components/group/group-member-list';
import { GroupNameForm } from '@/presentation/components/group/group-name-form';
import { InviteCandidates } from '@/presentation/components/group/invite-candidates';
import { LeaveGroupButton } from '@/presentation/components/group/leave-group-button';
import { StateMessage } from '@/presentation/components/state-message';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useGroupMembers, useMyGroups } from '@/presentation/queries/groups';
import { useAuthStore } from '@/presentation/stores/auth-store';

/**
 * グループ管理（#27・#28）。グループ名の変更・メンバーの削除・オーナーの譲渡はオーナーだけに出す（DB でもオーナー以外は拒否される）
 */
export default function GroupManageScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const myUserId = useAuthStore((s) => s.userId);
  const groups = useMyGroups();
  const members = useGroupMembers(groupId);

  if (groups.isError || members.isError) {
    return (
      <StateMessage
        message="グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{
          label: 'もう一度読み込む',
          onPress: () => void Promise.all([groups.refetch(), members.refetch()]),
        }}
      />
    );
  }
  if (!groups.data || !members.data) return <StateMessage />;

  const group = groups.data.find((g) => g.id === groupId);
  // 退出した・削除されたグループ
  if (!group) return <StateMessage message="このグループには参加していません。" />;

  const isOwner = members.data.some(
    (member) => member.userId === myUserId && member.role === 'owner',
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <View style={styles.section}>
          {isOwner ? (
            <GroupNameForm groupId={groupId} name={group.name} />
          ) : (
            <>
              <ThemedText type="smallBold">グループ名</ThemedText>
              <ThemedText>{group.name}</ThemedText>
            </>
          )}
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle">メンバー（{members.data.length}人）</ThemedText>
          <GroupMemberList
            groupId={groupId}
            members={members.data}
            myUserId={myUserId ?? null}
            isOwner={isOwner}
          />
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle">招待</ThemedText>
          <InviteCandidates groupId={groupId} />
        </View>

        <LeaveGroupButton
          groupId={groupId}
          groupName={group.name}
          isOwner={isOwner}
          memberCount={members.data.length}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.five,
  },
  section: {
    gap: Spacing.three,
  },
});
