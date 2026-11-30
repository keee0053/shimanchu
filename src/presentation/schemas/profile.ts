import { z } from 'zod';

import { BIRTH_DATE_VISIBILITIES, GENDERS, PROFILE_RULES } from '@/domain/entities/profile';
import { REGISTRATION_RULES } from '@/domain/entities/registration';
import {
  getJstToday,
  isBirthDateInAllowedRange,
  parseIsoDate,
} from '@/domain/services/registration-birth-date';

const {
  DISPLAY_NAME_MAX_LENGTH,
  PUBLIC_ID_MIN_LENGTH,
  PUBLIC_ID_MAX_LENGTH,
  PUBLIC_ID_PATTERN,
  MIN_AGE_YEARS,
  MAX_AGE_YEARS,
} = REGISTRATION_RULES;

export const profileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, '表示名を入力してください')
    .max(DISPLAY_NAME_MAX_LENGTH, `${DISPLAY_NAME_MAX_LENGTH}文字以内で入力してください`),
  publicId: z
    .string()
    .trim()
    .regex(
      PUBLIC_ID_PATTERN,
      `公開 ID は半角英小文字と数字の${PUBLIC_ID_MIN_LENGTH}〜${PUBLIC_ID_MAX_LENGTH}文字で入力してください`,
    ),
  bio: z
    .string()
    .trim()
    .max(PROFILE_RULES.BIO_MAX_LENGTH, `${PROFILE_RULES.BIO_MAX_LENGTH}文字以内で入力してください`),
  birthDate: z
    .string()
    .trim()
    .min(1, '生年月日を入力してください')
    .superRefine((value, ctx) => {
      const parsed = parseIsoDate(value);
      if (!parsed) {
        ctx.addIssue({ code: 'custom', message: 'YYYY-MM-DD の有効な日付で入力してください' });
        return;
      }
      if (!isBirthDateInAllowedRange(parsed, getJstToday(new Date()))) {
        ctx.addIssue({
          code: 'custom',
          message: `生年月日は${MIN_AGE_YEARS}歳以上${MAX_AGE_YEARS}歳以下の日付で入力してください`,
        });
      }
    }),
  birthDateVisibility: z.enum(BIRTH_DATE_VISIBILITIES),
  gender: z.enum(GENDERS),
  discoverable: z.boolean(),
});

export type ProfileFormData = z.infer<typeof profileFormSchema>;
