import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileDetailView } from '@/presentation/components/profile/profile-detail-view';
import { StateMessage } from '@/presentation/components/state-message';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useAuthStore } from '@/presentation/stores/auth-store';

/** マイページ（自分のプロフィール詳細と設定への導線 #23） */
export default function MyPageScreen() {
  const myUserId = useAuthStore((s) => s.userId);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.container}>
        <View style={styles.header}>
          <ThemedText type="subtitle">マイページ</ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="設定を開く"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <ThemedView type="backgroundElement" style={styles.settingsButton}>
              <ThemedText type="smallBold">設定</ThemedText>
            </ThemedView>
          </Pressable>
        </View>

        {myUserId ? <ProfileDetailView userId={myUserId} /> : <StateMessage />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  settingsButton: {
    paddingVertical: Spacing.one + 2,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.75,
  },
});
