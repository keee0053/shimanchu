// メールアドレスとパスワードでの登録・ログイン（#141）
// パスワードのルールは Supabase の Auth の設定（supabase/config.toml の minimum_password_length・
// password_requirements = "letters_digits"、ホストはダッシュボードの設定）と合わせる

export const EMAIL_AUTH_RULES = {
  PASSWORD_MIN_LENGTH: 8,
  /** Supabase が受け付けるパスワードの最大の長さ（72バイト。半角だけにしているので72文字） */
  PASSWORD_MAX_LENGTH: 72,
  /** メールで届く確認コードの桁数（supabase/config.toml の otp_length） */
  VERIFICATION_CODE_LENGTH: 6,
} as const;

/**
 * パスワードがルールに合わないときの理由
 * - too_short / too_long: 長さが範囲外
 * - invalid_characters: 半角の英字・数字・記号以外（全角・空白など）を含む
 * - missing_letter / missing_digit: 英字・数字を1文字も含まない
 */
export type PasswordRuleViolation =
  'too_short' | 'too_long' | 'invalid_characters' | 'missing_letter' | 'missing_digit';
