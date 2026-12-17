import { isAuthApiError, isAuthRetryableFetchError } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import type { AuthRepository } from '@/domain/repositories/auth-repository';

import { supabase } from './client';

// Web でログインの窓からアプリに戻ったとき、その窓を閉じる（iOS・Android では何もしない）
WebBrowser.maybeCompleteAuthSession();

// ログインが終わったときにブラウザから戻る先。Development Build では `shimanchu://auth/callback`
// Supabase の Auth の Redirect URLs に登録してある必要がある（#3。`shimanchu://**` を登録済み）
const AUTH_CALLBACK_PATH = 'auth/callback';
const redirectTo = makeRedirectUri({ path: AUTH_CALLBACK_PATH });

/**
 * ログインの戻り先の URL か。Android では戻り先が普通のリンクとしても届き、
 * Expo Router が画面を移してしまうので、`src/app/+native-intent.tsx` で見分けて止める
 */
export function isAuthCallbackUrl(url: string): boolean {
  return url.includes(AUTH_CALLBACK_PATH);
}

// Google のログイン画面で「キャンセル」したときに戻ってくるエラー
const ACCESS_DENIED = 'access_denied';

function readParam(params: Linking.QueryParams | null, key: string): string | undefined {
  const value = params?.[key];
  return typeof value === 'string' ? value : undefined;
}

// Supabase Auth のエラーコード（https://supabase.com/docs/guides/auth/debugging/error-codes）
const RATE_LIMIT_CODES = new Set(['over_email_send_rate_limit', 'over_request_rate_limit']);

/** 短い間に試しすぎて断られたか */
function isRateLimited(error: unknown): boolean {
  return (
    isAuthApiError(error) &&
    (error.status === 429 || (error.code != null && RATE_LIMIT_CODES.has(error.code)))
  );
}

/**
 * メールを送れなかったか（SMTP の設定の誤り・送信先のサーバーの拒否など）。
 * 専用のエラーコードはなく、500 と「Error sending confirmation email」などのメッセージで返る。
 * supabase-js は 5xx を `AuthApiError` ではなく `AuthRetryableFetchError` にする
 */
function isEmailSendFailed(error: unknown): boolean {
  return (
    isAuthRetryableFetchError(error) &&
    error.status === 500 &&
    /^Error sending .*email/.test(error.message)
  );
}

/** Supabase Auth の API がこのエラーコードで断ったか */
function hasCode(error: unknown, ...codes: string[]): boolean {
  return isAuthApiError(error) && error.code != null && codes.includes(error.code);
}

export const supabaseAuthRepository: AuthRepository = {
  async signInWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        // アプリの中でブラウザを開くので、Supabase には URL を作らせるだけにする
        skipBrowserRedirect: true,
        // 端末に Google アカウントが複数あっても選べるように、毎回アカウントの選択画面を出す
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw error;

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    // 閉じた・ほかのログインの画面が開いていた
    if (result.type !== 'success') return { ok: false, reason: 'cancelled' };

    const { queryParams } = Linking.parse(result.url);
    const errorCode = readParam(queryParams, 'error');
    if (errorCode === ACCESS_DENIED) return { ok: false, reason: 'cancelled' };
    if (errorCode) {
      throw new Error(readParam(queryParams, 'error_description') ?? errorCode);
    }

    const code = readParam(queryParams, 'code');
    if (!code) throw new Error('ログインの結果を受け取れませんでした。');

    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;

    return { ok: true };
  },

  async signInWithPassword(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (hasCode(error, 'invalid_credentials')) return { ok: false, reason: 'invalid_credentials' };
    if (hasCode(error, 'email_not_confirmed')) return { ok: false, reason: 'email_not_confirmed' };
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (error) throw error;
    return { ok: true };
  },

  async signUpWithEmail(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (hasCode(error, 'user_already_exists', 'email_exists')) {
      return { ok: false, reason: 'already_registered' };
    }
    if (hasCode(error, 'weak_password')) return { ok: false, reason: 'weak_password' };
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (isEmailSendFailed(error)) return { ok: false, reason: 'email_send_failed' };
    if (error) throw error;
    // メールアドレスの確認が必須の設定では、確認済みのアドレスで登録してもエラーにならず、
    // identities が空のユーザーが返る（登録済みかどうかを他人に知られないための Supabase の動き）。メールも送られない
    if (data.user?.identities?.length === 0) return { ok: false, reason: 'already_registered' };
    return { ok: true };
  },

  async verifySignUpCode(email, code) {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
    // コードが違うときも期限切れと同じ otp_expired が返る
    if (hasCode(error, 'otp_expired')) return { ok: false, reason: 'invalid_code' };
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (error) throw error;
    return { ok: true };
  },

  async resendSignUpCode(email) {
    const { error } = await supabase.auth.resend({ email, type: 'signup' });
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (isEmailSendFailed(error)) return { ok: false, reason: 'email_send_failed' };
    if (error) throw error;
    return { ok: true };
  },

  async sendPasswordResetCode(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (isEmailSendFailed(error)) return { ok: false, reason: 'email_send_failed' };
    if (error) throw error;
    return { ok: true };
  },

  async verifyPasswordResetCode(email, code) {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
    if (hasCode(error, 'otp_expired')) return { ok: false, reason: 'invalid_code' };
    if (isRateLimited(error)) return { ok: false, reason: 'rate_limited' };
    if (error) throw error;
    return { ok: true };
  },

  async updatePassword(password) {
    const { error } = await supabase.auth.updateUser({ password });
    if (hasCode(error, 'weak_password')) return { ok: false, reason: 'weak_password' };
    if (hasCode(error, 'same_password')) return { ok: false, reason: 'same_password' };
    if (error) throw error;
    return { ok: true };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentUserId() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session?.user.id ?? null;
  },

  onAuthStateChange(listener) {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      listener(session?.user.id ?? null, { isPasswordRecovery: event === 'PASSWORD_RECOVERY' });
    });
    return () => subscription.unsubscribe();
  },
};
