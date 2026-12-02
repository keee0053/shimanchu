import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * Supabase Auth のセッションを保存するストレージ（iOS・Android 用）。
 *
 * セッションは大きく SecureStore に直接入らないため、項目ごとに AES-256 の鍵を作って SecureStore に置き、
 * AES-GCM で暗号化したセッションを AsyncStorage に置く（Supabase の推奨例と同じ構成）。
 *
 * - 鍵が無い・復号できない（以前の平文のセッション、壊れたデータ、バックアップから戻した端末など）ときは
 *   暗号文と鍵を消してセッションなしとして扱う（再ログインになる）。平文の保存には戻さない
 * - ログアウトでは Supabase が `removeItem` を呼ぶので、暗号文と鍵を両方消す
 * - 値（トークン・鍵）はログに出さない
 * - 鍵と暗号文は別々に読み書きするため、同じキーへの操作は1つずつ順番に実行する
 */

// SecureStore のキーに使えるのは英数字と `.` `-` `_` だけ。Supabase のキー（`sb-<ref>-auth-token`）はそのまま使える
const keyName = (key: string) => `${key}.encryption-key`;

// 暗号化の入力は base64 の文字列で渡す。日本語（Google の表示名など）を含むため、先に ASCII に直してから base64 にする
const toBase64 = (text: string) => btoa(encodeURIComponent(text));
const fromBase64 = (base64: string) => decodeURIComponent(atob(base64));

// キーごとに、実行中・待ち中の最後の操作を持つ
const queues = new Map<string, Promise<unknown>>();

/**
 * 同じキーへの操作を1つずつ順番に実行する。
 * 保存（鍵 → 暗号文の順に書く）の途中で読み込みが割り込むと、新しい鍵と古い暗号文の組を読んで
 * 復号に失敗し、セッションを消してしまうため
 */
function runInOrder<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve();
  // 前の操作が失敗しても、次の操作は実行する
  const current = previous.then(task, task);
  const settled = current.catch(() => undefined);
  queues.set(key, settled);
  void settled.then(() => {
    if (queues.get(key) === settled) queues.delete(key);
  });
  return current;
}

async function remove(key: string): Promise<void> {
  // 片方が失敗しても両方が終わるまで待つ。先に返すと、遅れて終わった削除が次に保存した値を消してしまう
  const results = await Promise.allSettled([
    AsyncStorage.removeItem(key),
    SecureStore.deleteItemAsync(keyName(key)),
  ]);
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}

async function decrypt(encrypted: string, encodedKey: string): Promise<string> {
  const encryptionKey = await AESEncryptionKey.import(encodedKey, 'base64');
  const sealed = AESSealedData.fromCombined(encrypted);
  return fromBase64(await aesDecryptAsync(sealed, encryptionKey, { output: 'base64' }));
}

async function read(key: string): Promise<string | null> {
  const [encrypted, encodedKey] = await Promise.all([
    AsyncStorage.getItem(key),
    // Android でバックアップから戻した端末などでは鍵を読めずに失敗する。鍵が無いのと同じに扱う
    SecureStore.getItemAsync(keyName(key)).catch(() => null),
  ]);
  if (encrypted === null && encodedKey === null) return null;

  if (encrypted !== null && encodedKey !== null) {
    try {
      return await decrypt(encrypted, encodedKey);
    } catch {
      // 復号できない値は下で消す（中身はログに出さない）
    }
  }

  // 片方だけ残っている・復号できない
  console.warn('保存されたログイン情報を読めなかったため削除しました。再ログインが必要です。');
  await remove(key);
  return null;
}

async function write(key: string, value: string): Promise<void> {
  // Supabase の推奨例と同じく、保存のたびに新しい鍵を作る
  const encryptionKey = await AESEncryptionKey.generate();
  const sealed = await aesEncryptAsync(toBase64(value), encryptionKey);
  const [encrypted, encodedKey] = await Promise.all([
    sealed.combined('base64'),
    encryptionKey.encoded('base64'),
  ]);
  // 鍵を先に書く。途中で失敗しても、古い暗号文が新しい鍵で読めずに消されるだけで平文は残らない
  await SecureStore.setItemAsync(keyName(key), encodedKey);
  await AsyncStorage.setItem(key, encrypted);
}

export const encryptedSessionStorage = {
  getItem: (key: string) => runInOrder(key, () => read(key)),
  setItem: (key: string, value: string) => runInOrder(key, () => write(key, value)),
  removeItem: (key: string) => runInOrder(key, () => remove(key)),
};
