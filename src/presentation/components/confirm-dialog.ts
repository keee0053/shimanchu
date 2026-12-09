import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message: string;
  /** 実行するボタンの文言 */
  confirmLabel: string;
  /** 削除・退出など、取り消せない操作か（iOS では赤いボタンになる） */
  destructive?: boolean;
  onConfirm: () => void;
};

/**
 * 操作の前の確認ダイアログ。iOS・Android は Alert、Web はブラウザの確認ダイアログを出す
 * （react-native-web の Alert.alert は何も表示せず、ボタンの onPress も呼ばれないため）
 */
export function confirmAction({
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
}: ConfirmOptions) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: 'キャンセル', style: 'cancel' },
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
