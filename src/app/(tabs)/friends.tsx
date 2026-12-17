import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FriendList } from '@/presentation/components/friend/friend-list';
import { ReceivedFriendRequests } from '@/presentation/components/friend/received-friend-requests';
import { SentFriendRequests } from '@/presentation/components/friend/sent-friend-requests';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { BottomTabInset, Spacing } from '@/presentation/constants/theme';
import {
  useMyFriends,
  useReceivedFriendRequests,
  useSentFriendRequests,
} from '@/presentation/queries/friends';

/**
 * 友達タブ（#151）: 届いた申請・友達一覧・送った申請。
 * 申請は Realtime で受け取らず、タブを開いたときと引っ張って更新したときに読み直す
 */
export default function FriendsScreen() {
  // 一覧は各セクションが表示する。ここでは読み直すための refetch だけ使う（関数は描画ごとに変わらない）
  const { refetch: refetchFriends } = useMyFriends();
  const { refetch: refetchReceived } = useReceivedFriendRequests();
  const { refetch: refetchSent } = useSentFriendRequests();
  const [refreshing, setRefreshing] = useState(false);

  const refetchAll = useCallback(
    () => Promise.all([refetchFriends(), refetchReceived(), refetchSent()]),
    [refetchFriends, refetchReceived, refetchSent],
  );

  // タブを開くたびに、届いた申請などを読み直す
  useFocusEffect(
    useCallback(() => {
      void refetchAll();
    }, [refetchAll]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchAll();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />
          }
        >
          <View style={styles.header}>
            <ThemedText type="title">友達</ThemedText>
            {/* Link の asChild は子の関数の style を落とし、背景が消えて文字が見えなくなるため、router で移る */}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/friend-search')}
              style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
            >
              <ThemedText style={styles.searchButtonText}>友達を探す</ThemedText>
            </Pressable>
          </View>

          <ReceivedFriendRequests />
          <FriendList />
          <SentFriendRequests />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

// TODO(#14): テーマカラーの整備にあわせてボタンの色を共通テーマに統一する
const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.four + BottomTabInset,
    gap: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchButton: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    backgroundColor: '#0284C7',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontWeight: 700,
  },
  pressed: {
    opacity: 0.75,
  },
});
