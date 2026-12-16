import { EMAIL_AUTH_RULES, type PasswordRuleViolation } from '@/domain/entities/email-auth';

// 空白を除く半角の英字・数字・記号（ASCII の ! から ~ まで）
const ALLOWED_CHARACTERS = /^[\x21-\x7E]*$/;
const LETTER = /[A-Za-z]/;
const DIGIT = /[0-9]/;

/**
 * パスワードがルール（8〜72文字・半角の英字・数字・記号だけ・英字と数字を1文字以上ずつ）に合うか確かめる。
 * 合えば null、合わなければ最初に見つかった理由を返す
 */
export function findPasswordRuleViolation(password: string): PasswordRuleViolation | null {
  if (!ALLOWED_CHARACTERS.test(password)) return 'invalid_characters';
  if (password.length < EMAIL_AUTH_RULES.PASSWORD_MIN_LENGTH) return 'too_short';
  if (password.length > EMAIL_AUTH_RULES.PASSWORD_MAX_LENGTH) return 'too_long';
  if (!LETTER.test(password)) return 'missing_letter';
  if (!DIGIT.test(password)) return 'missing_digit';
  return null;
}
