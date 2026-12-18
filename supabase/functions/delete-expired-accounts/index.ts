import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import {
  createAdminClient,
  deleteAccount,
  PAGE_SIZE,
  removeFolderFiles,
} from '../_shared/account-deletion.ts';

const GROUP_ICONS_BUCKET = 'group-icons';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * すでに消えたグループ（最後のメンバーの退出・アカウント削除の連鎖）のアイコン画像を
 * group-icons バケットから掃除する（#197）
 */
async function cleanupOrphanedGroupIcons(
  supabase: SupabaseClient,
): Promise<{ cleaned: number; failed: number }> {
  const folderNames: string[] = [];
  let offset = 0;

  while (true) {
    const { data: entries, error: listError } = await supabase.storage
      .from(GROUP_ICONS_BUCKET)
      .list('', { limit: PAGE_SIZE, offset, sortBy: { column: 'name', order: 'asc' } });
    if (listError) throw listError;
    if (!entries.length) break;

    for (const entry of entries) {
      if (entry.id === null && UUID_PATTERN.test(entry.name)) {
        folderNames.push(entry.name);
      }
    }

    offset += entries.length;
    if (entries.length < PAGE_SIZE) break;
  }

  let cleaned = 0;
  let failed = 0;

  for (let i = 0; i < folderNames.length; i += PAGE_SIZE) {
    const chunk = folderNames.slice(i, i + PAGE_SIZE);
    const { data: existingGroups, error: groupsError } = await supabase
      .from('groups')
      .select('id')
      .in('id', chunk);
    if (groupsError) throw groupsError;

    const existingIds = new Set(existingGroups.map((group) => group.id));
    for (const groupId of chunk) {
      if (existingIds.has(groupId)) continue;
      try {
        cleaned += await removeFolderFiles(supabase, GROUP_ICONS_BUCKET, groupId);
      } catch {
        failed += 1;
      }
    }
  }

  return { cleaned, failed };
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const { key, supabase } = createAdminClient();
  if (request.headers.get('apikey') !== key) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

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
      await deleteAccount(supabase, profile.id);
      deleted += 1;
    } catch {
      failed += 1;
    }
  }

  let cleanedGroupIcons = 0;
  let groupIconCleanupFailed = 0;
  try {
    const result = await cleanupOrphanedGroupIcons(supabase);
    cleanedGroupIcons = result.cleaned;
    groupIconCleanupFailed = result.failed;
  } catch {
    groupIconCleanupFailed += 1;
  }

  const hasFailure = failed > 0 || groupIconCleanupFailed > 0;
  return Response.json(
    { deleted, failed, cleanedGroupIcons, groupIconCleanupFailed },
    { status: hasFailure ? 500 : 200 },
  );
});
