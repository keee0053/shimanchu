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
    if (error) throw error;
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
    } = supabase.auth.onAuthStateChange((_event, session) => {
      listener(session?.user.id ?? null);
    });
    return () => subscription.unsubscribe();
  },
};
