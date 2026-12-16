import type { PasswordRuleViolation } from '@/domain/entities/email-auth';
import { findPasswordRuleViolation } from '@/domain/services/password';

describe('findPasswordRuleViolation', () => {
  it.each<{ name: string; password: string; expected: PasswordRuleViolation | null }>([
    { name: '英字と数字を含む8文字は使える', password: 'abcdefg1', expected: null },
    { name: '大文字と数字でも使える', password: 'ABCDEFG1', expected: null },
    { name: '記号を含んでも使える', password: 'abc-123!', expected: null },
    { name: '72文字は使える', password: `${'a'.repeat(71)}1`, expected: null },
    { name: '7文字は短い', password: 'abcdef1', expected: 'too_short' },
    { name: '空は短い', password: '', expected: 'too_short' },
    { name: '73文字は長い', password: `${'a'.repeat(72)}1`, expected: 'too_long' },
    { name: '英字がない', password: '12345678', expected: 'missing_letter' },
    { name: '記号と数字だけでは英字がない', password: '!!!!1234', expected: 'missing_letter' },
    { name: '数字がない', password: 'abcdefgh', expected: 'missing_digit' },
    { name: '空白を含む', password: 'abcd efg1', expected: 'invalid_characters' },
    { name: '全角の英数字を含む', password: 'ａｂｃｄｅｆｇ１', expected: 'invalid_characters' },
    { name: 'ひらがなを含む', password: 'abcdefg1あ', expected: 'invalid_characters' },
    {
      name: '使えない文字があれば短さより先に知らせる',
      password: 'あ1',
      expected: 'invalid_characters',
    },
  ])('$name', ({ password, expected }) => {
    expect(findPasswordRuleViolation(password)).toBe(expected);
  });
});
