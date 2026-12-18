import { Colors } from '@/presentation/constants/theme';
import { useColorScheme } from '@/presentation/hooks/use-color-scheme';

/** 端末のライト・ダークの設定に合わせたテーマの色を返す */
export function useTheme() {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? 'dark' : 'light';

  return Colors[theme];
}
