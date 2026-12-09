import { createClient } from 'npm:@supabase/supabase-js@2';

const PAGE_SIZE = 100;
const BUCKET = 'profile-images';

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

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const key = secretKey();
  if (request.headers.get('apikey') !== key) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const expiredProfiles: { id: string }[] = [];
  let deleted = 0;
  let failed = 0;
  let offset = 0;

  while (true) {
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id')
      .not('deletion_requested_at', 'is', null)
      .lte('deletion_requested_at', cutoff)
      .order('deletion_requested_at')
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1);

    if (profilesError) throw profilesError;
    if (!profiles.length) break;
    expiredProfiles.push(...profiles);
    offset += profiles.length;
    if (profiles.length < PAGE_SIZE) break;
  }

  for (const profile of expiredProfiles) {
    try {
      while (true) {
        const { data: files, error: listError } = await supabase.storage
          .from(BUCKET)
          .list(profile.id, { limit: PAGE_SIZE, offset: 0 });
        if (listError) throw listError;

        // フォルダ（id が null）は remove で消えず、同じものが返り続けて止まらなくなるので、ファイルだけを消す
        const paths = files
          .filter((file) => file.id !== null)
          .map((file) => `${profile.id}/${file.name}`);
        if (!paths.length) break;

        const { error: removeError } = await supabase.storage.from(BUCKET).remove(paths);
        if (removeError) throw removeError;
      }

      const { error: deleteError } = await supabase.auth.admin.deleteUser(profile.id);
      if (deleteError) throw deleteError;
      deleted += 1;
    } catch {
      failed += 1;
    }
  }

  return Response.json({ deleted, failed }, { status: failed ? 500 : 200 });
});
