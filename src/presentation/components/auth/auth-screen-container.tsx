import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthScreenContainerProps = {
  title: string;
  description?: string;
  /** 'cream': 固定クリーム配色（ログイン・新規登録画面向け） */
  tone?: 'default' | 'cream';
  /** 'brand': アプリ名を大きく中央に見せる見出し（ログイン画面向け） */
  titleVariant?: 'subtitle' | 'brand';
  safeAreaEdges?: readonly Edge[];
  children: ReactNode;
};

/**
 * ログイン・新規登録・確認コード入力・パスワード再設定など、認証画面の共通枠。
 * キーボードで入力欄が隠れないようにし、縦に長いときはスクロールできるようにする
 */
export function AuthScreenContainer({
  title,
  description,
  tone = 'default',
  titleVariant = 'subtitle',
  safeAreaEdges = ['bottom'],
  children,
}: AuthScreenContainerProps) {
  const theme = useTheme();
  const isCream = tone === 'cream';
  const Container = isCream ? View : ThemedView;

  return (
    <Container
      style={[
        styles.container,
        { backgroundColor: isCream ? PROFILE_UI_COLORS.surface : theme.surface },
      ]}
    >
      {isCream && (
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
            contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
            headerShadowVisible: false,
            headerTintColor: PROFILE_UI_COLORS.text,
          }}
        />
      )}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={safeAreaEdges} style={styles.container}>
          <ScrollView
            style={styles.container}
            contentContainerStyle={[styles.content, isCream && styles.creamContent]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.heading, titleVariant === 'brand' && styles.brandHeading]}>
              {titleVariant === 'brand' ? (
                <ThemedText style={styles.brandTitle}>{title}</ThemedText>
              ) : (
                <ThemedText type="subtitle" style={isCream ? styles.creamTitle : undefined}>
                  {title}
                </ThemedText>
              )}
              {description && (
                <ThemedText
                  type="small"
                  themeColor={isCream ? undefined : 'textSecondary'}
                  style={[styles.centerText, isCream && styles.creamDescription]}
                >
                  {description}
                </ThemedText>
              )}
            </View>
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  creamContent: {
    paddingHorizontal: Spacing.four + 4,
    paddingBottom: Spacing.five,
  },
  heading: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.five,
  },
  brandHeading: {
    paddingTop: Spacing.six,
  },
  brandTitle: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: 3,
    color: PROFILE_UI_COLORS.text,
  },
  creamTitle: {
    color: PROFILE_UI_COLORS.text,
  },
  creamDescription: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  centerText: {
    textAlign: 'center',
  },
});
