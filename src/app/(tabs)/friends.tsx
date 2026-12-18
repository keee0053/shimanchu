import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FriendList } from '@/presentation/components/friend/friend-list';
import { ReceivedFriendRequests } from '@/presentation/components/friend/received-friend-requests';
import { SentFriendRequests } from '@/presentation/components/friend/sent-friend-requests';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { BottomTabInset, Spacing } from '@/presentation/constants/theme';
import {
  useMyFriends,
  useReceivedFriendRequests,
  useSentFriendRequests,
} from '@/presentation/queries/friends';

/**
 * 友達タブ（#151 #164）: 届いた申請・友達一覧・送った申請。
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
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={PROFILE_UI_COLORS.accent}
              colors={[PROFILE_UI_COLORS.accent]}
              onRefresh={() => void handleRefresh()}
            />
          }
        >
          <View style={styles.header}>
            <ThemedText style={styles.headerTitle}>友達</ThemedText>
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five + BottomTabInset,
    gap: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  headerTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.text,
  },
  searchButton: {
    paddingVertical: 9,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.accent,
    flexShrink: 0,
  },
  searchButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
