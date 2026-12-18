import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';

import {
  type DateParts,
  formatIsoDate,
  getBirthDateRange,
  parseIsoDate,
} from '@/domain/services/registration-birth-date';
import { BirthDateWheel } from '@/presentation/components/form/birth-date-wheel';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useJstToday } from '@/presentation/hooks/use-jst-today';
import { useTheme } from '@/presentation/hooks/use-theme';

type BirthDateFormat = 'ja' | 'slash';

type BirthDateFieldProps = {
  /** YYYY-MM-DD。未選択は空文字 */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
  displayFormat?: BirthDateFormat;
  placeholder?: string;
  textColor?: string;
  placeholderTextColor?: string;
  /** 入力欄の見た目を画面に合わせて上書きする（エラーの枠線より前に当てる） */
  style?: StyleProp<ViewStyle>;
};

// ピッカーとは端末のタイムゾーンの Date でやりとりし、年月日だけを取り出す
function toLocalDate({ year, month, day }: DateParts): Date {
  return new Date(year, month - 1, day);
}

function fromLocalDate(date: Date): string {
  return formatIsoDate({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
}

function formatLabel(value: string, displayFormat: BirthDateFormat): string | null {
  const parsed = parseIsoDate(value);
  if (!parsed) return null;
  if (displayFormat === 'slash') {
    const month = String(parsed.month).padStart(2, '0');
    const day = String(parsed.day).padStart(2, '0');
    return `${parsed.year}/${month}/${day}`;
  }
  return `${parsed.year}年${parsed.month}月${parsed.day}日`;
}

/**
 * 生年月日の入力（日付ピッカー。範囲は120年前〜18年前の今日）
 * iOS は下から出るシートでホイール、Android はダイアログ、Web は YYYY-MM-DD の文字入力
 */
export function BirthDateField({
  value,
  onChange,
  onBlur,
  hasError = false,
  displayFormat = 'ja',
  placeholder,
  textColor,
  placeholderTextColor,
  style,
}: BirthDateFieldProps) {
  const theme = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  // 日付が変わったら選べる範囲も変える（送信時のスキーマの判定とそろえる）
  const { today, refresh: refreshToday } = useJstToday();
  const range = useMemo(() => getBirthDateRange(today), [today]);
  const minimumDate = toLocalDate(range.min);
  const maximumDate = toLocalDate(range.max);
  const parsed = parseIsoDate(value);
  const pickerValue = parsed ? toLocalDate(parsed) : maximumDate;
  const [iosDraft, setIosDraft] = useState(pickerValue);
  const resolvedTextColor = textColor ?? theme.text;
  const resolvedPlaceholderColor = placeholderTextColor ?? theme.textSecondary;

  if (Platform.OS === 'web') {
    return (
      <TextInput
        accessibilityLabel="生年月日"
        placeholder={placeholder ?? '例: 2003-05-15'}
        placeholderTextColor={resolvedPlaceholderColor}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        style={[styles.field, { color: resolvedTextColor }, style, hasError && styles.fieldError]}
      />
    );
  }

  const close = () => {
    setIsOpen(false);
    onBlur?.();
  };

  const label = formatLabel(value, displayFormat);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ? `生年月日 ${label}` : '生年月日を選ぶ'}
        onPress={() => {
          // 開く瞬間に日付を取り直す（日付が変わった直後でも、新たに18歳になった日を選べるように）
          const latestMax = toLocalDate(getBirthDateRange(refreshToday()).max);
          setIosDraft(parsed ? toLocalDate(parsed) : latestMax);
          setIsOpen(true);
        }}
        style={({ pressed }) => [
          styles.field,
          style,
          hasError && styles.fieldError,
          pressed && styles.pressed,
        ]}
      >
        <ThemedText style={{ color: label ? resolvedTextColor : resolvedPlaceholderColor }}>
          {label ?? placeholder ?? '選んでください'}
        </ThemedText>
      </Pressable>

      {isOpen && Platform.OS === 'android' && (
        <DateTimePicker
          value={pickerValue}
          mode="date"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          positiveButton={{ label: '決定' }}
          negativeButton={{ label: 'キャンセル' }}
          onValueChange={(_event, date) => {
            onChange(fromLocalDate(date));
            close();
          }}
          onDismiss={close}
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={isOpen} transparent animationType="slide" onRequestClose={close}>
          <Pressable accessibilityLabel="閉じる" style={styles.backdrop} onPress={close} />
          <ThemedView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable accessibilityRole="button" onPress={close} hitSlop={Spacing.two}>
                <ThemedText themeColor="textSecondary">キャンセル</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                hitSlop={Spacing.two}
                onPress={() => {
                  onChange(fromLocalDate(iosDraft));
                  close();
                }}
              >
                <ThemedText type="smallBold" style={styles.doneText}>
                  決定
                </ThemedText>
              </Pressable>
            </View>
            <BirthDateWheel
              value={iosDraft}
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={setIosDraft}
            />
          </ThemedView>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  fieldError: {
    borderColor: PROFILE_UI_COLORS.error,
  },
  pressed: {
    opacity: 0.75,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  sheet: {
    paddingBottom: Spacing.five,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.three,
  },
  doneText: {
    color: PROFILE_UI_COLORS.accentMutedText,
    fontSize: 16,
  },
});
