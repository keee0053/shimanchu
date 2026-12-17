import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/presentation/components/themed-text';
import { CreamToggleSwitch } from '@/presentation/components/ui/cream-toggle-switch';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import {
  usePresenceSettings,
  useUpdateShareWithFriends,
  useUpdateShareWithNonFriends,
} from '@/presentation/queries/presence-settings';

/** 位置情報の共有設定画面（友達全員・友達ではないメンバー全員の 2 つのスイッチ） */
export default function PresenceSettingsScreen() {
  const settings = usePresenceSettings();
  const updateShareWithFriends = useUpdateShareWithFriends();
  const updateShareWithNonFriends = useUpdateShareWithNonFriends();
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

  const { shareWithFriends, shareWithNonFriends } = settings.data;
  const isNonFriendShared = shareWithNonFriends === true;

  const handleToggleFriends = (value: boolean) => {
    if (updateShareWithFriends.isPending || shareWithFriends === value) return;
    setErrorMessage(null);
    updateShareWithFriends.mutate(value, {
      onError: () => {
        setErrorMessage(
          '友達への公開設定の更新結果を確認できませんでした。現在の表示を確認して、必要ならもう一度お試しください。',
        );
      },
    });
  };

  const handleSelectNonFriends = (value: boolean) => {
    if (updateShareWithNonFriends.isPending || shareWithNonFriends === value) return;
    setErrorMessage(null);
    updateShareWithNonFriends.mutate(value, {
      onError: () => {
        setErrorMessage(
          '友達ではないメンバーへの公開設定の更新結果を確認できませんでした。現在の表示を確認して、必要ならもう一度お試しください。',
        );
      },
    });
  };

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

          {/* 公開範囲の 2 つのスイッチ */}
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.iconSquare}>
                <ThemedText style={styles.iconSquareLabel}>友達</ThemedText>
              </View>
              <View style={styles.rowText}>
                <ThemedText style={styles.rowTitle}>友達に見せる</ThemedText>
                <ThemedText style={styles.rowSubtitle}>
                  {shareWithFriends ? '友達全員に今いる島を共有中' : '友達全員に今いる島は非公開'}
                </ThemedText>
              </View>
              <CreamToggleSwitch
                accessibilityLabel="友達全員に今いる島を見せる"
                value={shareWithFriends}
                disabled={updateShareWithFriends.isPending}
                onValueChange={handleToggleFriends}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.switchSection}>
              <View style={styles.row}>
                <View style={styles.iconSquare}>
                  <ThemedText style={styles.iconSquareLabel}>非友達</ThemedText>
                </View>
                <View style={styles.rowText}>
                  <ThemedText style={styles.rowTitle}>友達ではないメンバーに見せる</ThemedText>
                  <ThemedText style={styles.rowSubtitle}>
                    {shareWithNonFriends === null
                      ? '未設定（現在は非公開）'
                      : isNonFriendShared
                        ? '同じグループの非友達全員に共有中'
                        : '同じグループの非友達全員に非公開'}
                  </ThemedText>
                </View>
                <CreamToggleSwitch
                  accessibilityLabel="友達ではないグループメンバー全員に今いる島を見せる"
                  value={isNonFriendShared}
                  disabled={updateShareWithNonFriends.isPending}
                  onValueChange={handleSelectNonFriends}
                />
              </View>

              {shareWithNonFriends === null && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="友達ではないメンバーに非公開のまま確定する"
                  accessibilityState={{ disabled: updateShareWithNonFriends.isPending }}
                  disabled={updateShareWithNonFriends.isPending}
                  onPress={() => handleSelectNonFriends(false)}
                  style={({ pressed }) => [
                    styles.confirmPrivateButton,
                    updateShareWithNonFriends.isPending && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <ThemedText style={styles.confirmPrivateButtonText}>
                    非公開のまま確定する
                  </ThemedText>
                </Pressable>
              )}
            </View>
          </View>

          {/* 公開範囲・履歴の見え方についての説明 */}
          <View style={styles.infoCard}>
            <ThemedText style={styles.infoBullet}>
              • オフにしても相手には分かりません。相手の島に表示されなくなるだけです。
            </ThemedText>
            <ThemedText style={styles.infoBullet}>
              • オンにし直した後の分だけ履歴が見えます。オフにしていた間の履歴は見えません。
            </ThemedText>
            <ThemedText style={styles.infoBullet}>
              • 「友達ではないメンバーに見せる」は、同じグループにいる友達以外の全員に適用されます。
            </ThemedText>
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
    paddingVertical: Spacing.three + 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(92, 84, 75, 0.45)',
    marginVertical: Spacing.three + 2,
  },
  switchSection: {
    gap: Spacing.two + 2,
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
  },
  iconSquareLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: PROFILE_UI_COLORS.textSecondary,
  },
  rowText: {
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
  confirmPrivateButton: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  confirmPrivateButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: PROFILE_UI_COLORS.text,
  },
  infoCard: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderRadius: 18,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three + 2,
    gap: Spacing.two,
  },
  infoBullet: {
    fontSize: 13,
    lineHeight: 20,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
