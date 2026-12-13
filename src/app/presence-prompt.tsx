import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useUpdateShareWithNonFriends } from '@/presentation/queries/presence-settings';

/**
 * 友達ではない人がいるグループに初めて入ったときの確認モーダル（#31 #67）
 */
export default function PresencePromptModal() {
  const updateShareWithNonFriends = useUpdateShareWithNonFriends();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSelect = (shareWithNonFriends: boolean) => {
    if (updateShareWithNonFriends.isPending) return;
    setErrorMessage(null);
    updateShareWithNonFriends.mutate(shareWithNonFriends, {
      onSuccess: () => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/');
        }
      },
      onError: () => {
        setErrorMessage('設定を保存できませんでした。通信状況を確認して、もう一度お試しください。');
      },
    });
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <ThemedText type="subtitle">
            友達ではないグループメンバーにも、今いる島を見せますか？
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.infoBox}>
            <ThemedText type="small" themeColor="textSecondary">
              •
              同じグループにいる、まだ友達ではないメンバー向けの全体設定です（友達はデフォルトで見える設定になっています）。
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              •
              「見せない」を選んでも、相手には非公開であることが分からず、島に表示されないだけです。
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              • あとから「設定 →
              島の公開設定」でいつでも変更でき、1人ずつ個別に切り替えることもできます。
            </ThemedText>
          </ThemedView>

          {errorMessage && (
            <ThemedText type="small" style={styles.errorText}>
              {errorMessage}
            </ThemedText>
          )}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: updateShareWithNonFriends.isPending }}
              disabled={updateShareWithNonFriends.isPending}
              onPress={() => handleSelect(true)}
              style={({ pressed }) => [
                styles.primaryButton,
                updateShareWithNonFriends.isPending && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {updateShareWithNonFriends.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>見せる</ThemedText>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: updateShareWithNonFriends.isPending }}
              disabled={updateShareWithNonFriends.isPending}
              onPress={() => handleSelect(false)}
              style={({ pressed }) => [
                styles.secondaryButton,
                updateShareWithNonFriends.isPending && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold">見せない</ThemedText>
            </Pressable>
          </View>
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
  infoBox: {
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  errorText: {
    color: '#DC2626',
  },
  actions: {
    gap: Spacing.three,
  },
  primaryButton: {
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(128, 128, 128, 0.4)',
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
  },
});
