import type { BirthDateVisibility } from '@/domain/entities/profile';
import {
  calculateAge,
  formatBirthDateJa,
  formatRelativeUpdatedAt,
  resolveVisibleBirthDateAndAge,
} from '@/domain/services/profile-display';
import type { DateParts } from '@/domain/services/registration-birth-date';

describe('calculateAge', () => {
  it.each<{ name: string; birthDate: string; today: DateParts; expected: number | null }>([
    {
      name: '誕生日の前日はまだ歳を取らない',
      birthDate: '2000-05-10',
      today: { year: 2026, month: 5, day: 9 },
      expected: 25,
    },
    {
      name: '誕生日当日は歳を取る',
      birthDate: '2000-05-10',
      today: { year: 2026, month: 5, day: 10 },
      expected: 26,
    },
    {
      name: '誕生日の翌日は歳を取っている',
      birthDate: '2000-05-10',
      today: { year: 2026, month: 5, day: 11 },
      expected: 26,
    },
    {
      name: 'うるう年（2/29）生まれは平年の 2/28 ではまだ歳を取らない',
      birthDate: '2004-02-29',
      today: { year: 2026, month: 2, day: 28 },
      expected: 21,
    },
    {
      name: 'うるう年（2/29）生まれは平年の 3/1 に歳を取る',
      birthDate: '2004-02-29',
      today: { year: 2026, month: 3, day: 1 },
      expected: 22,
    },
    {
      name: 'うるう年（2/29）生まれはうるう年の 2/29 当日に歳を取る',
      birthDate: '2004-02-29',
      today: { year: 2024, month: 2, day: 29 },
      expected: 20,
    },
    {
      name: '存在しない日付は null',
      birthDate: '2005-02-29',
      today: { year: 2026, month: 5, day: 10 },
      expected: null,
    },
    {
      name: '未来日は null',
      birthDate: '2027-01-01',
      today: { year: 2026, month: 5, day: 10 },
      expected: null,
    },
  ])('$name', ({ birthDate, today, expected }) => {
    expect(calculateAge(birthDate, today)).toBe(expected);
  });
});

describe('resolveVisibleBirthDateAndAge', () => {
  const today: DateParts = { year: 2026, month: 12, day: 9 };

  it.each<{
    name: string;
    birthDate: string | null;
    age: number | null;
    visibility: BirthDateVisibility;
    expected: { birthDate: string | null; age: number | null };
  }>([
    {
      name: 'full は生年月日と計算した年齢を両方返す',
      birthDate: '2000-12-09',
      age: 25,
      visibility: 'full',
      expected: { birthDate: '2000-12-09', age: 26 },
    },
    {
      name: 'age（本人など birthDate あり）は生年月日を隠して年齢だけ返す',
      birthDate: '2000-12-09',
      age: 26,
      visibility: 'age',
      expected: { birthDate: null, age: 26 },
    },
    {
      name: 'age（他人で birthDate が null）は DB の age を返す',
      birthDate: null,
      age: 24,
      visibility: 'age',
      expected: { birthDate: null, age: 24 },
    },
    {
      name: 'hidden は値があっても両方 null を返す',
      birthDate: '2000-12-09',
      age: 26,
      visibility: 'hidden',
      expected: { birthDate: null, age: null },
    },
  ])('$name', ({ birthDate, age, visibility, expected }) => {
    expect(resolveVisibleBirthDateAndAge({ birthDate, age, visibility, today })).toEqual(expected);
  });
});

describe('formatBirthDateJa', () => {
  it.each<{ name: string; input: string; expected: string }>([
    { name: 'YYYY-MM-DD を日本語表記にする', input: '2000-04-05', expected: '2000年4月5日' },
    { name: '不正な形式はそのまま返す', input: 'invalid', expected: 'invalid' },
  ])('$name', ({ input, expected }) => {
    expect(formatBirthDateJa(input)).toBe(expected);
  });
});

describe('formatRelativeUpdatedAt', () => {
  const now = new Date('2026-12-09T12:00:00Z');

  it.each<{ name: string; updatedAt: string; expected: string }>([
    { name: '1分未満はたった今', updatedAt: '2026-12-09T11:59:30Z', expected: 'たった今' },
    { name: '1時間未満は○分前', updatedAt: '2026-12-09T11:45:00Z', expected: '15分前' },
    { name: '24時間未満は○時間前', updatedAt: '2026-12-09T09:00:00Z', expected: '3時間前' },
    { name: '24時間以上は○日前', updatedAt: '2026-12-07T12:00:00Z', expected: '2日前' },
  ])('$name', ({ updatedAt, expected }) => {
    expect(formatRelativeUpdatedAt(updatedAt, now)).toBe(expected);
  });
});
