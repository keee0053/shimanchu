// 開発用: 呼んだ本人のアカウントを30日の猶予なしで、その場で削除する。
// ALLOW_IMMEDIATE_ACCOUNT_DELETION=true のとき（ローカルの Supabase。config.toml の [edge_runtime.secrets]）だけ動く。
// ホストにはデプロイしない（.github/workflows/migrations.yml は delete-expired-accounts だけをデプロイする）
import { createAdminClient, deleteAccount } from '../_shared/account-deletion.ts';

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  if (Deno.env.get('ALLOW_IMMEDIATE_ACCOUNT_DELETION') !== 'true') {
    return Response.json({ error: 'Immediate account deletion is disabled' }, { status: 403 });
  }

  const jwt = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!jwt) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { supabase } = createAdminClient();
  const { data, error } = await supabase.auth.getUser(jwt);
  if (error || !data.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await deleteAccount(supabase, data.user.id);
  return Response.json({ deleted: true });
});
