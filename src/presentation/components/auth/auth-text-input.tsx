import type { ComponentProps } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

type AuthTextInputProps = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  hasError?: boolean;
  /** 'cream': 固定クリーム配色（ログイン・新規登録画面向け） */
  tone?: 'default' | 'cream';
};

/** ログイン・新規登録・パスワード再設定の入力欄。エラーのときは枠を赤くする */
export function AuthTextInput({
  hasError = false,
  tone = 'default',
  ...props
}: AuthTextInputProps) {
  const theme = useTheme();
  const isCream = tone === 'cream';

  return (
    <TextInput
      placeholderTextColor={isCream ? PROFILE_UI_COLORS.textSecondary : theme.textSecondary}
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      style={[
        styles.input,
        {
          backgroundColor: isCream ? PROFILE_UI_COLORS.field : theme.field,
          color: isCream ? PROFILE_UI_COLORS.text : theme.text,
        },
        hasError && styles.inputError,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    // エラーのときだけ枠線の色を付ける
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  inputError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
});
