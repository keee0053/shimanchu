import { z } from 'zod';

import { GROUP_RULES } from '@/domain/entities/group';
import { GROUP_INVITE_CODE_RULES } from '@/domain/entities/group-join-request';
import {
  isValidGroupInviteCode,
  normalizeGroupInviteCode,
} from '@/domain/services/group-invite-code';

/** グループ名の入力（作成・変更で共通） */
export const groupNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'グループ名を入力してください')
    // DB の char_length と同じく、絵文字なども1文字として数える（length は UTF-16 の単位で数えるため使わない）
    .refine(
      (name) => [...name].length <= GROUP_RULES.NAME_MAX_LENGTH,
      `${GROUP_RULES.NAME_MAX_LENGTH}文字以内で入力してください`,
    ),
});

export type GroupNameInput = z.infer<typeof groupNameSchema>;

/**
 * 招待コードの入力（#186）。全角・小文字・ハイフン・空白は DB と同じルールで整えてから確かめる。
 * 送るのは整えたあとのコード（ハイフンなしの8文字）
 */
export const groupInviteCodeSchema = z.object({
  code: z
    .string()
    .transform(normalizeGroupInviteCode)
    .refine((code) => code.length > 0, '招待コードを入力してください')
    .refine(
      (code) => code.length === 0 || isValidGroupInviteCode(code),
      `招待コードは英字と数字の${GROUP_INVITE_CODE_RULES.LENGTH}文字です（例: ABCD-2345）`,
    ),
});

export type GroupInviteCodeInput = z.input<typeof groupInviteCodeSchema>;
export type GroupInviteCodeOutput = z.output<typeof groupInviteCodeSchema>;
