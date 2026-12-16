import type { ComponentProps } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthTextInputProps = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  hasError?: boolean;
};

/** ログイン・新規登録・パスワード再設定の入力欄。エラーのときは枠を赤くする */
export function AuthTextInput({ hasError = false, ...props }: AuthTextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      style={[
        styles.input,
        { backgroundColor: theme.field, color: theme.text },
        hasError && styles.inputError,
      ]}
    />
  );
}

// TODO(#14): エラーの色もテーマの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
  input: {
    // エラーのときだけ枠線の色を付ける
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  inputError: {
    borderColor: '#DC2626',
  },
});
