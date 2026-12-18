import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const PAGE_SIZE = 100;
const PROFILE_IMAGES_BUCKET = 'profile-images';

function secretKey(): string {
  const keysValue = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keysValue) {
    const keys = JSON.parse(keysValue) as Record<string, string>;
    const key = keys.default;
    if (key) return key;
  }

  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacyKey) return legacyKey;
  throw new Error('Supabase server secret is not configured');
}

/** サーバーの秘密鍵と、それで作った RLS を通らないクライアント */
export function createAdminClient(): { key: string; supabase: SupabaseClient } {
  const key = secretKey();
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { key, supabase };
}

export async function removeFolderFiles(
  supabase: SupabaseClient,
  bucket: string,
  folder: string,
): Promise<number> {
  let removed = 0;
  while (true) {
    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list(folder, { limit: PAGE_SIZE, offset: 0 });
    if (listError) throw listError;

    // フォルダ（id が null）は remove で消えず、同じものが返り続けて止まらなくなるので、ファイルだけを消す
    const paths = files.filter((file) => file.id !== null).map((file) => `${folder}/${file.name}`);
    if (!paths.length) break;

    const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
    if (removeError) throw removeError;
    removed += paths.length;
  }
  return removed;
}

/**
 * アカウントを削除する。プロフィール画像を消してから Auth ユーザーを消し、
 * プロフィール・友達関係・島の履歴・招待などは外部キーの cascade で消える
 */
export async function deleteAccount(supabase: SupabaseClient, userId: string): Promise<void> {
  await removeFolderFiles(supabase, PROFILE_IMAGES_BUCKET, userId);

  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw error;
}
