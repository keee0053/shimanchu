import {
  formatGroupInviteCode,
  isValidGroupInviteCode,
  normalizeGroupInviteCode,
} from '@/domain/services/group-invite-code';

describe('normalizeGroupInviteCode', () => {
  it.each<{ name: string; input: string; expected: string }>([
    { name: 'そのままの形は変えない', input: 'ABCD2345', expected: 'ABCD2345' },
    { name: '小文字は大文字にする', input: 'abcd2345', expected: 'ABCD2345' },
    { name: 'ハイフンを除く', input: 'ABCD-2345', expected: 'ABCD2345' },
    { name: '前後と間の空白を除く', input: ' AB CD 2345 ', expected: 'ABCD2345' },
    { name: '全角の英数字は半角にする', input: 'ＡＢＣＤ２３４５', expected: 'ABCD2345' },
    { name: '全角の小文字も大文字の半角にする', input: 'ａｂｃｄ２３４５', expected: 'ABCD2345' },
    { name: '全角のハイフン・長音記号を除く', input: 'ABCD－2345ー', expected: 'ABCD2345' },
    { name: '全角の空白を除く', input: 'ABCD　2345', expected: 'ABCD2345' },
  ])('$name', ({ input, expected }) => {
    expect(normalizeGroupInviteCode(input)).toBe(expected);
  });
});

describe('isValidGroupInviteCode', () => {
  it.each<{ name: string; code: string; expected: boolean }>([
    { name: '使える文字の8文字なら true', code: 'ABCD2345', expected: true },
    { name: '7文字なら false', code: 'ABCD234', expected: false },
    { name: '9文字なら false', code: 'ABCD23456', expected: false },
    { name: '空なら false', code: '', expected: false },
    { name: '数字の 0 を含むと false', code: 'ABCD2340', expected: false },
    { name: '英字の O を含むと false', code: 'ABCO2345', expected: false },
    { name: '数字の 1 を含むと false', code: 'ABCD2341', expected: false },
    { name: '英字の I を含むと false', code: 'ABCI2345', expected: false },
    { name: '英字の L を含むと false', code: 'ABCL2345', expected: false },
    { name: '小文字は false（先に正規化する）', code: 'abcd2345', expected: false },
    { name: 'ハイフンを含むと false（先に正規化する）', code: 'ABCD-2345', expected: false },
  ])('$name', ({ code, expected }) => {
    expect(isValidGroupInviteCode(code)).toBe(expected);
  });
});

describe('formatGroupInviteCode', () => {
  it.each<{ name: string; code: string; expected: string }>([
    { name: '8文字なら4文字ずつハイフンでつなぐ', code: 'ABCD2345', expected: 'ABCD-2345' },
    { name: '8文字でなければそのまま返す', code: 'ABC', expected: 'ABC' },
  ])('$name', ({ code, expected }) => {
    expect(formatGroupInviteCode(code)).toBe(expected);
  });
});
