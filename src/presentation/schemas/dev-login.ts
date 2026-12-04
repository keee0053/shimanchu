import { z } from 'zod';

/** 開発用のログイン（ローカルの Supabase のテストユーザー）の入力 */
export const devLoginSchema = z.object({
  email: z.email('メールアドレスを入力してください'),
  password: z.string().min(1, 'パスワードを入力してください'),
});

export type DevLoginInput = z.infer<typeof devLoginSchema>;
