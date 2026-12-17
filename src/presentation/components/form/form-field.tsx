import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';

type FormFieldProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
};

/** 入力欄の枠。ラベル・補足・エラーを入力欄の上下に並べる */
export function FormField({ label, required = false, hint, error, children }: FormFieldProps) {
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">
        {label}
        {required && <ThemedText style={styles.requiredMark}> 必須</ThemedText>}
      </ThemedText>
      {hint && (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
      {children}
      {error && <FormErrorText message={error} />}
    </View>
  );
}

/** 固定クリーム背景画面用の入力欄枠 */
export function CreamFormField({ label, hint, error, children }: Omit<FormFieldProps, 'required'>) {
  return (
    <View style={styles.creamField}>
      <ThemedText style={styles.creamLabel}>{label}</ThemedText>
      {children}
      {hint && <ThemedText style={styles.creamHint}>{hint}</ThemedText>}
      {error && <FormErrorText message={error} />}
    </View>
  );
}

/** フォームのエラーメッセージ */
export function FormErrorText({ message }: { message: string }) {
  return (
    <ThemedText type="small" style={styles.errorText}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  requiredMark: {
    color: PROFILE_UI_COLORS.error,
    fontSize: 12,
    fontWeight: 700,
  },
  creamField: {
    gap: 6,
  },
  creamLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: PROFILE_UI_COLORS.text,
  },
  creamHint: {
    fontSize: 12,
    lineHeight: 16,
    color: PROFILE_UI_COLORS.textSecondary,
  },
  errorText: {
    color: PROFILE_UI_COLORS.error,
  },
});
