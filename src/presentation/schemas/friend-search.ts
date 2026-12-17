import { z } from 'zod';

import { REGISTRATION_RULES } from '@/domain/entities/registration';

const { PUBLIC_ID_MIN_LENGTH, PUBLIC_ID_MAX_LENGTH, PUBLIC_ID_PATTERN } = REGISTRATION_RULES;

/** 友達検索の入力。公開 ID は英小文字なので、大文字で入れても小文字に直してから探す（#151） */
export const friendSearchSchema = z.object({
  publicId: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, '公開 ID を入力してください')
    .regex(
      PUBLIC_ID_PATTERN,
      `公開 ID は半角の英字か数字で${PUBLIC_ID_MIN_LENGTH}〜${PUBLIC_ID_MAX_LENGTH}文字です`,
    ),
});

export type FriendSearchInput = z.input<typeof friendSearchSchema>;
export type FriendSearchOutput = z.output<typeof friendSearchSchema>;
