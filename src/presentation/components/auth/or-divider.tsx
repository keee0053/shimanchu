import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

/** メールアドレスのフォームと Google のボタンの間に置く「または」の区切り */
export function OrDivider() {
  const theme = useTheme();
  const lineStyle = [styles.line, { backgroundColor: theme.textSecondary }];
  return (
    <View style={styles.row}>
      <View style={lineStyle} />
      <ThemedText type="small" themeColor="textSecondary">
        または
      </ThemedText>
      <View style={lineStyle} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
});
