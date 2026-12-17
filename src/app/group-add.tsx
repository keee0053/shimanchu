import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CreateGroupCard, JoinGroupCard } from '@/presentation/components/group/group-add-cards';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useReceivedInvitations } from '@/presentation/queries/group-invitations';

type Tab = 'create' | 'invitations';

/**
 * グループ追加（モーダル）。「新しい島を追加（作成）」と「コードで参加・届いている招待」を切り替える（#26・#27・#140）
 */
export default function GroupAddModal() {
  const { tab: initialTab } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(initialTab === 'invitations' ? 'invitations' : 'create');
  const invitations = useReceivedInvitations();
  const invitationCount = invitations.data?.length ?? 0;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
        }}
      />
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}
        >
          {/* 両方のタブを出したまま、表示だけを切り替える。
              隠したタブを外すと、入力中のグループ名が消え、作成・参加の途中で切り替えたときに
              完了後の処理（グループを開いて閉じる）が動かなくなるため */}
          <View style={tab !== 'create' && styles.hidden}>
            <CreateGroupCard
              onSwitchToJoin={() => setTab('invitations')}
              invitationCount={invitationCount}
            />
          </View>
          <View style={tab !== 'invitations' && styles.hidden}>
            <JoinGroupCard onSwitchToCreate={() => setTab('create')} />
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
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
  },
  hidden: {
    display: 'none',
  },
});
