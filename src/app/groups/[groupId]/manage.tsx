import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { InviteCandidates } from '@/presentation/components/group/invite-candidates';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';

/**
 * グループ管理。今は招待だけ（#27）。名前の変更・メンバーの削除・オーナーの譲渡・退出は #28 で足す
 */
export default function GroupManageScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <ThemedText type="subtitle">招待</ThemedText>
        <InviteCandidates groupId={groupId} />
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
    gap: Spacing.three,
  },
});
