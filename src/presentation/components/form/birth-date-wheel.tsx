export type BirthDateWheelProps = {
  value: Date;
  minimumDate: Date;
  maximumDate: Date;
  onChange: (date: Date) => void;
};

/** iOS だけで使う（birth-date-wheel.ios.tsx）。ほかの OS では何も出さない */
export function BirthDateWheel(_props: BirthDateWheelProps) {
  return null;
}
