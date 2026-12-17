import { Pressable, StyleSheet, View } from 'react-native';

import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

type CreamToggleSwitchProps = {
  value: boolean;
  disabled?: boolean;
  accessibilityLabel: string;
  onValueChange: (next: boolean) => void;
};

/** クリーム画面用の白トラック＋ターコイズ丸つまみスイッチ */
export function CreamToggleSwitch({
  value,
  disabled = false,
  accessibilityLabel,
  onValueChange,
}: CreamToggleSwitchProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [
        styles.switchTrack,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.switchThumb, value ? styles.switchThumbOn : styles.switchThumbOff]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switchTrack: {
    width: 54,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  switchThumbOn: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    alignSelf: 'flex-end',
  },
  switchThumbOff: {
    backgroundColor: '#D4C5AE',
    alignSelf: 'flex-start',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
