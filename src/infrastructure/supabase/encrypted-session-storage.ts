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
 */

// SecureStore のキーに使えるのは英数字と `.` `-` `_` だけ。Supabase のキー（`sb-<ref>-auth-token`）はそのまま使える
const keyName = (key: string) => `${key}.encryption-key`;

// 暗号化の入力は base64 の文字列で渡す。日本語（Google の表示名など）を含むため、先に ASCII に直してから base64 にする
const toBase64 = (text: string) => btoa(encodeURIComponent(text));
const fromBase64 = (base64: string) => decodeURIComponent(atob(base64));

async function removeItem(key: string): Promise<void> {
  await Promise.all([AsyncStorage.removeItem(key), SecureStore.deleteItemAsync(keyName(key))]);
}

async function decrypt(encrypted: string, encodedKey: string): Promise<string> {
  const encryptionKey = await AESEncryptionKey.import(encodedKey, 'base64');
  const sealed = AESSealedData.fromCombined(encrypted);
  return fromBase64(await aesDecryptAsync(sealed, encryptionKey, { output: 'base64' }));
}

async function getItem(key: string): Promise<string | null> {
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
  await removeItem(key);
  return null;
}

async function setItem(key: string, value: string): Promise<void> {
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

export const encryptedSessionStorage = { getItem, setItem, removeItem };
