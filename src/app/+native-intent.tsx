import { isAuthCallbackUrl } from '@/container';

// アプリの外から届いたリンクを、画面に移る前に書き換える
// https://docs.expo.dev/router/advanced/native-intent/
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    if (isAuthCallbackUrl(path)) {
      // ログインの戻り先は auth-repository が受け取るので、画面は移さない（Android で届く）。
      // 戻る前にアプリが終了していた場合はログインを続けられないので、ログイン画面を開く
      return initial ? '/login' : null;
    }
    return path;
  } catch {
    return path;
  }
}
