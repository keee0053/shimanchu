import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  type DateParts,
  formatIsoDate,
  getBirthDateRange,
  parseIsoDate,
} from '@/domain/services/registration-birth-date';
import { ThemedText } from '@/presentation/components/themed-text';
import { ThemedView } from '@/presentation/components/themed-view';
import { Spacing } from '@/presentation/constants/theme';
import { useJstToday } from '@/presentation/hooks/use-jst-today';
import { useTheme } from '@/presentation/hooks/use-theme';

type BirthDateFieldProps = {
  /** YYYY-MM-DD。未選択は空文字 */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
  variant?: 'default' | 'soft';
  displayFormat?: 'ja' | 'slash';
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

function formatLabel(value: string, displayFormat: 'ja' | 'slash'): string | null {
  const parsed = parseIsoDate(value);
  if (!parsed) return null;
  if (displayFormat === 'slash') {
    return `${parsed.year}/${String(parsed.month).padStart(2, '0')}/${String(parsed.day).padStart(2, '0')}`;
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
  variant = 'default',
  displayFormat = 'ja',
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
  const isSoft = variant === 'soft';

  if (Platform.OS === 'web') {
    return (
      <TextInput
        accessibilityLabel="生年月日"
        placeholder="例: 2003-05-15"
        placeholderTextColor={isSoft ? '#9A8C7A' : theme.textSecondary}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        style={[
          isSoft ? styles.fieldSoft : styles.field,
          { color: isSoft ? '#1A1A1A' : theme.text },
          hasError && (isSoft ? styles.fieldSoftError : styles.fieldError),
        ]}
      />
    );
  }

  const close = () => {
    setIsOpen(false);
    onBlur?.();
  };

  const label = formatLabel(value, displayFormat);
  const placeholderText = displayFormat === 'slash' ? 'xxxx/xx/xx' : '選んでください';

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
          isSoft ? styles.fieldSoft : styles.field,
          hasError && (isSoft ? styles.fieldSoftError : styles.fieldError),
          pressed && styles.pressed,
        ]}
      >
        {isSoft ? (
          <Text style={[styles.softText, !label && styles.softPlaceholder]}>
            {label ?? placeholderText}
          </Text>
        ) : (
          <ThemedText themeColor={label ? 'text' : 'textSecondary'}>
            {label ?? placeholderText}
          </ThemedText>
        )}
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
            <DateTimePicker
              value={iosDraft}
              mode="date"
              display="spinner"
              locale="ja_JP"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onValueChange={(_event, date) => setIosDraft(date)}
            />
          </ThemedView>
        </Modal>
      )}
    </>
  );
}

// TODO(#14): テーマカラーの整備にあわせて共通テーマに統一する
const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 10,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  fieldError: {
    borderColor: '#DC2626',
  },
  fieldSoft: {
    backgroundColor: '#FDECD2',
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  fieldSoftError: {
    borderColor: '#E03131',
  },
  softText: {
    fontSize: 15,
    color: '#1A1A1A',
  },
  softPlaceholder: {
    color: '#9A8C7A',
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
    color: '#0284C7',
    fontSize: 16,
  },
});
