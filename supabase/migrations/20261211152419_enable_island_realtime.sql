-- 島の画面の Realtime（Postgres Changes）配信を有効にする（#33 / #48）
-- ・user_presence: メンバーの島の移動をリアルタイムに反映する（RLS の SELECT ポリシーで公開先のみ配信）
-- ・group_members: メンバーの参加・役割変更・脱退をリアルタイムに反映する（RLS の SELECT ポリシーで同グループのみ配信）
alter publication supabase_realtime add table public.user_presence;
alter publication supabase_realtime add table public.group_members;
