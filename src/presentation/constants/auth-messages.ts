import type {
  EmailSignUpResult,
  PasswordSignInResult,
  SendCodeResult,
  UpdatePasswordResult,
  VerifyCodeResult,
} from '@/domain/repositories/auth-repository';

type AuthFailureReason = Extract<
  | PasswordSignInResult
  | EmailSignUpResult
  | VerifyCodeResult
  | SendCodeResult
  | UpdatePasswordResult,
  { ok: false }
>['reason'];

/** 認証の操作で入力し直してもらうときのメッセージ */
export const AUTH_FAILURE_MESSAGES: Record<AuthFailureReason, string> = {
  invalid_credentials: 'メールアドレスかパスワードが違います。',
  email_not_confirmed: 'メールアドレスの確認が済んでいません。',
  already_registered:
    'このメールアドレスはすでに登録されています。ログインしてください。Google で登録した場合は、Google でログインするか、パスワードの再設定からパスワードを決めてください。',
  weak_password: 'このパスワードは使えません。別のパスワードにしてください。',
  same_password: '今のパスワードと同じです。別のパスワードにしてください。',
  invalid_code: '確認コードが違うか、有効期限が切れています。',
  email_send_failed:
    '確認コードのメールを送れませんでした。時間をおいてもう一度お試しください。続くときはお問い合わせください。',
  rate_limited:
    '短い間に何度も試したため、受け付けられませんでした。しばらく待ってからお試しください。',
};

/** 通信の失敗など、思いがけない失敗のときのメッセージ */
export const AUTH_UNEXPECTED_ERROR_MESSAGE =
  'うまくいきませんでした。通信状況を確認して、もう一度お試しください。';
