/**
 * ログインの結果。
 * - cancelled: ログインの画面を閉じた（エラーではないので、何も表示せずにもう一度押せるようにする）
 * 通信の失敗など、それ以外の失敗はエラーとして投げる
 */
export type SignInResult = { ok: true } | { ok: false; reason: 'cancelled' };

// ログイン状態（セッション）を扱うリポジトリ
export type AuthRepository = {
  /** Google アカウントでログインする */
  signInWithGoogle(): Promise<SignInResult>;
  /**
   * メールアドレスとパスワードでログインする。開発ビルドで、ローカルの Supabase のテストユーザーに
   * ログインするためだけに使う（ローカルでは Google ログインを使えないため）。失敗したら例外を投げる
   */
  signInWithPassword(email: string, password: string): Promise<void>;
  /** ログアウトする */
  signOut(): Promise<void>;
  /** ログイン中のユーザーの ID。ログインしていなければ null */
  getCurrentUserId(): Promise<string | null>;
  /**
   * ログイン状態の変化を受け取る。ログインしていなければ null を渡す
   * 戻り値は購読の解除関数
   */
  onAuthStateChange(listener: (userId: string | null) => void): () => void;
};
