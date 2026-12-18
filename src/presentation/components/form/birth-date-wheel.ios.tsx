import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, environment } from '@expo/ui/swift-ui/modifiers';

import type { BirthDateWheelProps } from './birth-date-wheel';

/**
 * iOS の生年月日のホイール。community の DateTimePicker はホイールを左上に寄せて置くので、
 * SwiftUI の DatePicker を直接使って中央に置く
 */
export function BirthDateWheel({ value, minimumDate, maximumDate, onChange }: BirthDateWheelProps) {
  return (
    <Host matchContents={{ vertical: true }} alignment="top">
      <DatePicker
        selection={value}
        displayedComponents={['date']}
        range={{ start: minimumDate, end: maximumDate }}
        onDateChange={onChange}
        modifiers={[datePickerStyle('wheel'), environment('locale', 'ja_JP')]}
      />
    </Host>
  );
}
