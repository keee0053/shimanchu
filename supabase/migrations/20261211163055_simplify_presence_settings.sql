-- 島の公開設定を「友達全員に 1 つ」「友達ではないメンバー全員に 1 つ」の 2 つにする（#129）
-- ・友達への公開（初期値 true = 見せる）と公開開始日時を group_presence_settings に追加する
-- ・既存データで友達の中に 1 人でも非公開（share_presence = false）の相手がいるユーザーは、
--   安全側として友達全員への公開をオフ（false）に移行する
-- ・友達ではないメンバーへの公開判定から group_presence_overrides を外し、全体設定のみで判定する
-- ・旧テーブル（group_presence_overrides）と旧列（friendships.share_presence / share_presence_since）は
--   判定からは完全に外すが、アプリ側（#130）が参照を削除するまでの型チェック・動作互換性のため本マイグレーションでは残す

alter table public.group_presence_settings
  add column share_with_friends boolean not null default true,
  add column friends_shared_since timestamptz not null default '-infinity'::timestamptz;

comment on column public.group_presence_settings.share_with_friends is '友達全員に島を見せるか。行がない場合も初期値は true（見せる）';
comment on column public.group_presence_settings.friends_shared_since is '友達全員への公開をオフからオンにした日時。履歴はこれより後の分だけ見せる';

grant insert (share_with_friends) on public.group_presence_settings to authenticated;
grant update (share_with_friends) on public.group_presence_settings to authenticated;

-- 設定変更時の公開開始日時の自動記録を更新する
-- ・クライアントから shared_since / friends_shared_since を書き換えられないよう old を維持する
-- ・友達への公開は「オフ（false）からオン（true）」へ戻したときだけ now() に更新する
--   （別設定の変更で初めて行が作られたときに、従来の友達への公開履歴が途切れないようにするため）
create or replace function private.set_group_presence_settings_since()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.shared_since = old.shared_since;
    new.friends_shared_since = old.friends_shared_since;
  else
    new.shared_since = null;
    new.friends_shared_since = '-infinity'::timestamptz;
  end if;

  if new.share_with_non_friends
    and (tg_op = 'INSERT' or not coalesce(old.share_with_non_friends, false)) then
    new.shared_since = now();
  end if;

  if tg_op = 'UPDATE' and new.share_with_friends and not old.share_with_friends then
    new.friends_shared_since = now();
  end if;

  return new;
end;
$$;

-- 既存データ移行中は自動日時上書きトリガーを一時停止し、移行する履歴境界を保持する
alter table public.group_presence_settings disable trigger group_presence_settings_set_since;

-- 既存データ移行:
-- ・友達の中に 1 人でもオフ（share_presence = false）の相手がいるユーザーは、
--   安全側（隠していた相手に見えないように）として友達全員への公開を false で登録する
-- ・全員が true でも過去にオフ→オンにした相手（share_presence_since > created_at）がいる場合は、
--   旧公開開始日時の最大値を friends_shared_since へ安全側で移行する
insert into public.group_presence_settings (user_id, share_with_friends, friends_shared_since)
select
  f.user_id,
  bool_and(f.share_presence) as share_with_friends,
  coalesce(
    max(f.share_presence_since) filter (where f.share_presence_since > f.created_at),
    '-infinity'::timestamptz
  ) as friends_shared_since
from public.friendships f
group by f.user_id
having not bool_and(f.share_presence)
  or bool_or(f.share_presence_since > f.created_at)
on conflict (user_id) do update
  set share_with_friends = excluded.share_with_friends,
      friends_shared_since = greatest(
        public.group_presence_settings.friends_shared_since,
        excluded.friends_shared_since
      );

-- 友達ではないメンバーへの全体公開がオンのユーザーについて、個別上書き（group_presence_overrides）を安全側に集約する
-- ・1 人でも個別にオフ（visible = false）の相手がいるユーザーは、隠していた相手に見えないよう全体を false に落とす
-- ・個別にオフの相手がいない場合も、過去の非公開・再公開境界（visible_since / hidden_until）を shared_since へ集約する
update public.group_presence_settings s
set share_with_non_friends = not o.has_hidden,
    shared_since = greatest(s.shared_since, o.max_boundary)
from (
  select
    user_id,
    coalesce(bool_or(visible = false), false) as has_hidden,
    max(
      case
        when visible = false then now()
        else greatest(visible_since, hidden_until)
      end
    ) as max_boundary
  from public.group_presence_overrides
  group by user_id
) as o
where s.user_id = o.user_id
  and s.share_with_non_friends;

alter table public.group_presence_settings enable trigger group_presence_settings_set_since;

-- 友達ではないメンバーへの公開開始日時（個別上書き group_presence_overrides を外し、全体設定のみを見る）
create or replace function private.group_presence_since(p_user_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when s.share_with_non_friends then s.shared_since
  end
  from public.group_presence_settings s
  where s.user_id = p_user_id;
$$;

-- user_id の履歴を、ログイン中のユーザーがいつより後の分まで見てよいか
-- ・本人 → 全期間（-infinity）
-- ・削除申請中 → NULL（見られない）
-- ・友達 → group_presence_settings.share_with_friends（行なしは true 扱い）が true なら
--         friends_shared_since と友達になった日時（friendships.created_at）の遅いほう以降
-- ・友達ではない同じグループのメンバー → 全体設定の shared_since と同じグループにいるようになった日時の遅いほう以降
create or replace function private.presence_history_visible_since(p_user_id uuid)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_viewer_id uuid := (select auth.uid());
  v_friendship_created_at timestamptz;
  v_share_with_friends boolean;
  v_friends_shared_since timestamptz;
  v_together_since timestamptz;
  v_group_since timestamptz;
begin
  if v_viewer_id is null or not private.is_profile_active(p_user_id) then
    return null;
  end if;
  if p_user_id = v_viewer_id then
    return '-infinity'::timestamptz;
  end if;

  select f.created_at
  into v_friendship_created_at
  from public.friendships f
  where f.user_id = p_user_id
    and f.friend_id = v_viewer_id;

  if found then
    select s.share_with_friends, s.friends_shared_since
    into v_share_with_friends, v_friends_shared_since
    from public.group_presence_settings s
    where s.user_id = p_user_id;

    if not coalesce(v_share_with_friends, true) then
      return null;
    end if;

    return greatest(
      coalesce(v_friends_shared_since, '-infinity'::timestamptz),
      v_friendship_created_at
    );
  end if;

  select min(greatest(me.joined_at, other.joined_at))
  into v_together_since
  from public.group_members me
  join public.group_members other on other.group_id = me.group_id
  where me.user_id = v_viewer_id
    and other.user_id = p_user_id;

  if v_together_since is null then
    return null;
  end if;

  v_group_since := private.group_presence_since(p_user_id);
  if v_group_since is null then
    return null;
  end if;

  return greatest(v_group_since, v_together_since);
end;
$$;

-- 旧クライアント互換（#130 で旧列・旧テーブルを削除するまでの一時トリガー）
-- ・旧画面で友達ごとの公開（friendships.share_presence）が変更された場合:
--   1 人でも false があれば安全側として share_with_friends = false に落とし、
--   全員が true に戻ったときだけ share_with_friends = true に戻す（再公開日時は BEFORE トリガーが自動更新）
create or replace function private.sync_legacy_friendship_share_presence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_all_friends_shared boolean;
begin
  if new.share_presence is not distinct from old.share_presence then
    return new;
  end if;

  if not new.share_presence then
    insert into public.group_presence_settings (user_id, share_with_friends)
    values (new.user_id, false)
    on conflict (user_id) do update
      set share_with_friends = false
    where public.group_presence_settings.share_with_friends;
  else
    perform 1
    from public.group_presence_settings
    where user_id = new.user_id
    for update;

    select coalesce(bool_and(f.share_presence), true)
    into v_all_friends_shared
    from public.friendships f
    where f.user_id = new.user_id;

    if v_all_friends_shared then
      update public.group_presence_settings
      set share_with_friends = true
      where user_id = new.user_id
        and not share_with_friends;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function private.sync_legacy_friendship_share_presence() from public, anon, authenticated;

create trigger friendships_sync_legacy_share_presence
  after update of share_presence on public.friendships
  for each row execute function private.sync_legacy_friendship_share_presence();

-- ・旧画面で友達ではないメンバーの個別上書き（group_presence_overrides.visible）を false（見せない）にした場合:
--   全体設定が true のまま公開され続けないよう、安全側として share_with_non_friends = false に落とす
create or replace function private.sync_legacy_group_presence_override()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.visible = false then
    update public.group_presence_settings
    set share_with_non_friends = false
    where user_id = new.user_id
      and share_with_non_friends;
  end if;

  return new;
end;
$$;

revoke execute on function private.sync_legacy_group_presence_override() from public, anon, authenticated;

create trigger group_presence_overrides_sync_legacy_visible
  after insert or update of visible on public.group_presence_overrides
  for each row execute function private.sync_legacy_group_presence_override();
