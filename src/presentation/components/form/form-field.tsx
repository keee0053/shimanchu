import { StyleSheet } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

/** フォームのエラーメッセージ */
export function FormErrorText({ message }: { message: string }) {
  return (
    <ThemedText type="small" style={styles.errorText}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  errorText: {
    color: PROFILE_UI_COLORS.error,
  },
});
