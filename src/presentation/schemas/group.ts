import { z } from 'zod';

import { GROUP_RULES } from '@/domain/entities/group';

/** グループ作成の入力 */
export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'グループ名を入力してください')
    .max(GROUP_RULES.NAME_MAX_LENGTH, `${GROUP_RULES.NAME_MAX_LENGTH}文字以内で入力してください`),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
