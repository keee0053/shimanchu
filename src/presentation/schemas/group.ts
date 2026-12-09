import { z } from 'zod';

import { GROUP_RULES } from '@/domain/entities/group';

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
