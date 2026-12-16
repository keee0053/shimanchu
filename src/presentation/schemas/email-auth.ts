import { z } from 'zod';

import { EMAIL_AUTH_RULES, type PasswordRuleViolation } from '@/domain/entities/email-auth';
import { findPasswordRuleViolation } from '@/domain/services/password';

const { PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, VERIFICATION_CODE_LENGTH } = EMAIL_AUTH_RULES;

const PASSWORD_RULE_MESSAGES: Record<PasswordRuleViolation, string> = {
  too_short: `パスワードは${PASSWORD_MIN_LENGTH}文字以上にしてください`,
  too_long: `パスワードは${PASSWORD_MAX_LENGTH}文字以内にしてください`,
  invalid_characters:
    'パスワードには半角の英字・数字・記号だけを使ってください（空白は使えません）',
  missing_letter: 'パスワードには英字を1文字以上入れてください',
  missing_digit: 'パスワードには数字を1文字以上入れてください',
};

const emailField = z
  .string()
  .trim()
  .min(1, 'メールアドレスを入力してください')
  .pipe(z.email('メールアドレスの形式が正しくありません'));

/** 新しく決めるパスワード（新規登録・再設定）。ルールは domain のものを使う */
const newPasswordField = z.string().superRefine((value, ctx) => {
  const violation = findPasswordRuleViolation(value);
  if (violation) ctx.addIssue({ code: 'custom', message: PASSWORD_RULE_MESSAGES[violation] });
});

const passwordConfirmationField = z
  .string()
  .min(1, '確認のため、もう一度パスワードを入力してください');

const PASSWORD_MISMATCH = {
  message: 'パスワードが一致しません',
  path: ['passwordConfirmation'],
};

/** メールアドレスでの新規登録 */
export const emailSignUpSchema = z
  .object({
    email: emailField,
    password: newPasswordField,
    passwordConfirmation: passwordConfirmationField,
  })
  .refine((input) => input.password === input.passwordConfirmation, PASSWORD_MISMATCH);

export type EmailSignUpInput = z.infer<typeof emailSignUpSchema>;

/** メールアドレスとパスワードでのログイン。今のルールより前に作ったパスワードもあるので、ルールは確かめない */
export const emailSignInSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'パスワードを入力してください'),
});

export type EmailSignInInput = z.infer<typeof emailSignInSchema>;

/** メールで届いた確認コード */
export const verificationCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{${VERIFICATION_CODE_LENGTH}}$`),
      `メールに届いた${VERIFICATION_CODE_LENGTH}桁の数字を入力してください`,
    ),
});

export type VerificationCodeInput = z.infer<typeof verificationCodeSchema>;

/** パスワードの再設定の確認コードを送る先 */
export const passwordResetRequestSchema = z.object({
  email: emailField,
});

export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;

/** パスワードの再設定で決める新しいパスワード */
export const newPasswordSchema = z
  .object({
    password: newPasswordField,
    passwordConfirmation: passwordConfirmationField,
  })
  .refine((input) => input.password === input.passwordConfirmation, PASSWORD_MISMATCH);

export type NewPasswordInput = z.infer<typeof newPasswordSchema>;
