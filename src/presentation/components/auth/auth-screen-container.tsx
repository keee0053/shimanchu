import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthScreenContainerProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

/**
 * 確認コードの入力・パスワードの再設定など、ヘッダーのある認証の画面の枠。
 * キーボードで入力欄が隠れないようにし、縦に長いときはスクロールできるようにする
 */
export function AuthScreenContainer({ title, description, children }: AuthScreenContainerProps) {
  const theme = useTheme();
  return (
    <ThemedView style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={['bottom']} style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.heading}>
              <ThemedText type="subtitle">{title}</ThemedText>
              {description && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                  {description}
                </ThemedText>
              )}
            </View>
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ThemedView>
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
  heading: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.five,
  },
  centerText: {
    textAlign: 'center',
  },
});
