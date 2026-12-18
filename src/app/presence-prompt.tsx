import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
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
    <>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
        }}
      />
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <Text style={styles.title}>友達ではないグループメンバーにも、今いる島を見せますか？</Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              •
              同じグループにいる、まだ友達ではないメンバー向けの全体設定です（友達はデフォルトで見える設定になっています）。
            </Text>
            <Text style={styles.infoText}>
              •
              「見せない」を選んでも、相手には非公開であることが分からず、島に表示されないだけです。
            </Text>
            <Text style={styles.infoText}>
              • あとから「設定 →
              島の公開設定」でいつでも変更でき、1人ずつ個別に切り替えることもできます。
            </Text>
          </View>

          {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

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
                <ActivityIndicator color={PROFILE_UI_COLORS.onAccent} />
              ) : (
                <Text style={styles.primaryButtonText}>見せる</Text>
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
              <Text style={styles.secondaryButtonText}>見せない</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 32,
  },
  infoBox: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderColor: PROFILE_UI_COLORS.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  infoText: {
    color: PROFILE_UI_COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  errorText: {
    color: PROFILE_UI_COLORS.error,
    fontSize: 13,
  },
  actions: {
    gap: Spacing.three,
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: PROFILE_UI_COLORS.accent,
  },
  primaryButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  secondaryButtonText: {
    color: PROFILE_UI_COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
