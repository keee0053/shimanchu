import type { BirthDateVisibility, Gender } from '../entities/profile';
import { type DateParts, parseIsoDate } from './registration-birth-date';

export const GENDER_LABELS: Record<Gender, string> = {
  male: '男性',
  female: '女性',
  other: 'その他',
  unspecified: '未設定',
};

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * 生年月日（YYYY-MM-DD）と今日の日付から満年齢を計算する（#23）。
 * 形式不正・存在しない日付・未来日の場合は null を返す
 */
export function calculateAge(birthDate: string, today: DateParts): number | null {
  const birth = parseIsoDate(birthDate);
  if (!birth) return null;

  let age = today.year - birth.year;
  if (today.month < birth.month || (today.month === birth.month && today.day < birth.day)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

/**
 * 公開範囲（birth_date_visibility）に沿って表示する生年月日と年齢を解決する。
 * 他人の分は DB の profile_birthdays が公開範囲に合わせて返る値を使い、
 * 本人でも選んだ公開範囲どおりに表示する
 */
export function resolveVisibleBirthDateAndAge(input: {
  birthDate: string | null;
  age: number | null;
  visibility: BirthDateVisibility;
  today: DateParts;
}): { birthDate: string | null; age: number | null } {
  if (input.visibility === 'hidden') {
    return { birthDate: null, age: null };
  }

  const resolvedAge = input.birthDate ? calculateAge(input.birthDate, input.today) : input.age;
  if (input.visibility === 'age') {
    return { birthDate: null, age: resolvedAge };
  }

  return { birthDate: input.birthDate, age: resolvedAge };
}

/** YYYY-MM-DD を「YYYY年M月D日」に整形する */
export function formatBirthDateJa(birthDate: string): string {
  const parsed = parseIsoDate(birthDate);
  if (!parsed) return birthDate;
  return `${parsed.year}年${parsed.month}月${parsed.day}日`;
}

/** 最終更新日時を相対時刻（「たった今」「○分前」「○時間前」「○日前」）にする */
export function formatRelativeUpdatedAt(updatedAt: string, now: Date = new Date()): string {
  const diffMs = Math.max(0, now.getTime() - new Date(updatedAt).getTime());
  if (!Number.isFinite(diffMs)) return '';
  if (diffMs < MINUTE_MS) return 'たった今';
  if (diffMs < HOUR_MS) return `${Math.floor(diffMs / MINUTE_MS)}分前`;
  if (diffMs < DAY_MS) return `${Math.floor(diffMs / HOUR_MS)}時間前`;
  return `${Math.floor(diffMs / DAY_MS)}日前`;
}
