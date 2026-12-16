/**
 * 認証の操作の結果。利用者に知らせて入力し直してもらう失敗は `reason` で返す。
 * 通信の失敗など、それ以外の失敗はエラーとして投げる
 */
export type AuthResult<Reason extends string> = { ok: true } | { ok: false; reason: Reason };

/**
 * ログインの結果。
 * - cancelled: ログインの画面を閉じた（エラーではないので、何も表示せずにもう一度押せるようにする）
 */
export type SignInResult = AuthResult<'cancelled'>;

/**
 * メールアドレスとパスワードでのログインの結果
 * - invalid_credentials: メールアドレスかパスワードが違う
 * - email_not_confirmed: 登録したが、メールアドレスの確認（確認コードの入力）が済んでいない
 * - rate_limited: 短い間に試しすぎた
 */
export type PasswordSignInResult = AuthResult<
  'invalid_credentials' | 'email_not_confirmed' | 'rate_limited'
>;

/**
 * メールアドレスでの新規登録の結果。登録できたら、確認コードをメールで送っている
 * - already_registered: そのメールアドレスはもう登録・確認が済んでいる（Google で登録した場合も含む）
 * - weak_password: パスワードがサーバーのルールに合わない
 * - rate_limited: 短い間にメールを送りすぎた
 * - email_send_failed: 確認コードのメールを送れなかった（メールの送信の設定やサーバーの問題）
 */
export type EmailSignUpResult = AuthResult<
  'already_registered' | 'weak_password' | 'rate_limited' | 'email_send_failed'
>;

/**
 * 確認コードの検証の結果。正しければログインした状態になる
 * - invalid_code: コードが違う・期限が切れている
 * - rate_limited: 短い間に試しすぎた
 */
export type VerifyCodeResult = AuthResult<'invalid_code' | 'rate_limited'>;

/**
 * 確認コードのメールを送った結果
 * - rate_limited: 短い間にメールを送りすぎた
 * - email_send_failed: メールを送れなかった（メールの送信の設定やサーバーの問題）
 */
export type SendCodeResult = AuthResult<'rate_limited' | 'email_send_failed'>;

/**
 * パスワードの変更の結果
 * - weak_password: パスワードがサーバーのルールに合わない
 * - same_password: 今のパスワードと同じ
 */
export type UpdatePasswordResult = AuthResult<'weak_password' | 'same_password'>;

// ログイン状態（セッション）を扱うリポジトリ
export type AuthRepository = {
  /** Google アカウントでログインする */
  signInWithGoogle(): Promise<SignInResult>;
  /** メールアドレスとパスワードでログインする */
  signInWithPassword(email: string, password: string): Promise<PasswordSignInResult>;
  /** メールアドレスとパスワードで新規登録し、確認コードをメールで送る。確認が済むまではログインしない */
  signUpWithEmail(email: string, password: string): Promise<EmailSignUpResult>;
  /** 新規登録の確認コードを確かめる。正しければログインする */
  verifySignUpCode(email: string, code: string): Promise<VerifyCodeResult>;
  /** 新規登録の確認コードをもう一度送る */
  resendSignUpCode(email: string): Promise<SendCodeResult>;
  /**
   * パスワードの再設定の確認コードを送る。登録されていないメールアドレスでも成功を返す
   * （登録されているかどうかを他人に知られないため）
   */
  sendPasswordResetCode(email: string): Promise<SendCodeResult>;
  /** パスワードの再設定の確認コードを確かめる。正しければログインし、新しいパスワードを決められる */
  verifyPasswordResetCode(email: string, code: string): Promise<VerifyCodeResult>;
  /** ログイン中のユーザーのパスワードを変える */
  updatePassword(password: string): Promise<UpdatePasswordResult>;
  /** ログアウトする */
  signOut(): Promise<void>;
  /** ログイン中のユーザーの ID。ログインしていなければ null */
  getCurrentUserId(): Promise<string | null>;
  /**
   * ログイン状態の変化を受け取る。ログインしていなければ null を渡す。
   * パスワードの再設定の確認コードでログインしたときは `isPasswordRecovery` が true になる。
   * 戻り値は購読の解除関数
   */
  onAuthStateChange(
    listener: (userId: string | null, change: { isPasswordRecovery: boolean }) => void,
  ): () => void;
};
