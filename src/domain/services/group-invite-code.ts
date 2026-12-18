import { GROUP_INVITE_CODE_RULES } from '../entities/group-join-request';

const FULL_WIDTH_ALPHANUMERIC = /[Ａ-Ｚａ-ｚ０-９]/g;
// 空白と、ハイフンに見える文字（全角・長音記号などを含む）
const SEPARATORS = /[\s\-‐‑–—−ー－]/g;
const CODE_PATTERN = new RegExp(
  `^[${GROUP_INVITE_CODE_RULES.ALPHABET}]{${GROUP_INVITE_CODE_RULES.LENGTH}}$`,
);

/**
 * 入力された招待コードを DB と同じ形にする（#182）。
 * 全角の英数字を半角にし、大文字にして、空白とハイフンを除く（DB の request_to_join_group_by_code と同じ）
 */
export function normalizeGroupInviteCode(input: string): string {
  return input
    .replace(FULL_WIDTH_ALPHANUMERIC, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .toUpperCase()
    .replace(SEPARATORS, '');
}

/** 正規化した招待コードが、8文字で使える文字だけか */
export function isValidGroupInviteCode(normalized: string): boolean {
  return CODE_PATTERN.test(normalized);
}

/** 招待コードを見せる形（ABCD-2345）にする。8文字でなければそのまま返す */
export function formatGroupInviteCode(code: string): string {
  if (code.length !== GROUP_INVITE_CODE_RULES.LENGTH) return code;
  const half = GROUP_INVITE_CODE_RULES.LENGTH / 2;
  return `${code.slice(0, half)}-${code.slice(half)}`;
}
