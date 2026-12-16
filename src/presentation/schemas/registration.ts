import { z } from 'zod';

import { GENDERS, PROFILE_RULES } from '@/domain/entities/profile';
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
} = REGISTRATION_RULES;

/** アカウント登録（初回のプロフィール設定 #22）。同意は前画面で確認済み */
export const registrationSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, '名前を入力してください')
    .max(DISPLAY_NAME_MAX_LENGTH, `名前は${DISPLAY_NAME_MAX_LENGTH}文字以内で入力してください`),
  publicId: z
    .string()
    .trim()
    .min(1, 'ユーザーネームを入力してください')
    .regex(
      PUBLIC_ID_PATTERN,
      `ユーザーネームは半角の英小文字か数字で${PUBLIC_ID_MIN_LENGTH}〜${PUBLIC_ID_MAX_LENGTH}文字にしてください`,
    ),
  birthDate: z
    .string()
    .min(1, '生年月日を選んでください')
    .superRefine((value, ctx) => {
      const parsed = parseIsoDate(value);
      if (!parsed) {
        ctx.addIssue({ code: 'custom', message: '生年月日を正しく選んでください' });
        return;
      }
      if (!isBirthDateInAllowedRange(parsed, getJstToday(new Date()))) {
        ctx.addIssue({
          code: 'custom',
          message: `しまんちゅは${MIN_AGE_YEARS}歳以上の方だけ利用できます`,
        });
      }
    }),
  gender: z.enum(GENDERS),
  bio: z
    .string()
    .trim()
    .max(PROFILE_RULES.BIO_MAX_LENGTH, `${PROFILE_RULES.BIO_MAX_LENGTH}文字以内で入力してください`),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
