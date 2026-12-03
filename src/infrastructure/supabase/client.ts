import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';
import { encryptedSessionStorage } from './encrypted-session-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY が未設定です。.env.example を参考に .env.local を作成してください。',
  );
}

/**
 * 認証セッションの保存先
 * - iOS・Android: 鍵を SecureStore、暗号化したセッションを AsyncStorage に保存する
 * - Web: SecureStore が使えず、鍵を同じブラウザに置いても守りにならないため、AsyncStorage（localStorage）に平文で保存する
 * - Web (SSR): window が無いためストレージを使わない
 */
function sessionStorage() {
  if (Platform.OS !== 'web') return encryptedSessionStorage;
  if (typeof window !== 'undefined') return AsyncStorage;
  return undefined;
}

export const supabase = createClient<Database>(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: sessionStorage(),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // OAuth（Google ログイン）の戻り先の URL にトークンを載せず、1回だけ使えるコードを受け取ってセッションに替える
    flowType: 'pkce',
  },
});

// フォアグラウンド時のみトークンを自動更新する（Supabase 推奨設定）
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
