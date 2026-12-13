-- アカウント削除の30日猶予期間と、期限到来後のサーバー側削除（#35）

alter table public.profiles
  add column deletion_requested_at timestamptz;

comment on column public.profiles.deletion_requested_at is
  '本人がアカウント削除を申請した日時。30日間は本人以外に非表示にし、期限後にサーバー側で削除する';

grant select (deletion_requested_at) on public.profiles to authenticated;

-- 他のユーザーにプロフィールを公開できる状態かを、RLS / security definer 関数から共通利用する。
create function private.is_profile_active(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
      and p.deletion_requested_at is null
  );
$$;

revoke execute on function private.is_profile_active(uuid) from public, anon;
grant execute on function private.is_profile_active(uuid) to authenticated;

-- 本人は取り消しのため申請日時を読める。申請中でも他の人には出さない。
drop policy "友達のプロフィールを読める" on public.profiles;
create policy "友達のプロフィールを読める"
  on public.profiles for select
  to authenticated
  using (
    deletion_requested_at is null
    and exists (
      select 1 from public.friendships f
      where f.user_id = (select auth.uid()) and f.friend_id = profiles.id
    )
  );

drop policy "申請してきた相手のプロフィールを読める" on public.profiles;
create policy "申請してきた相手のプロフィールを読める"
  on public.profiles for select
  to authenticated
  using (
    deletion_requested_at is null
    and exists (
      select 1 from public.friend_requests r
      where r.recipient_id = (select auth.uid())
        and r.requester_id = profiles.id
        and r.status = 'pending'
    )
  );

drop policy "同じグループのメンバーのプロフィールを読める" on public.profiles;
create policy "同じグループのメンバーのプロフィールを読める"
  on public.profiles for select
  to authenticated
  using (deletion_requested_at is null and public.shares_group_with(id));

drop policy "招待の相手のプロフィールを読める" on public.profiles;
create policy "招待の相手のプロフィールを読める"
  on public.profiles for select
  to authenticated
  using (deletion_requested_at is null and public.has_pending_group_invitation_with(id));

-- グループのメンバー一覧にも削除申請中の人を返さない。
drop policy "メンバーは同じグループのメンバーを読める" on public.group_members;
create policy "メンバーは同じグループのメンバーを読める"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id) and private.is_profile_active(user_id));

drop policy "本人は自分の友達一覧を読める" on public.friendships;
create policy "本人は自分の友達一覧を読める"
  on public.friendships for select
  to authenticated
  using (user_id = (select auth.uid()) and private.is_profile_active(friend_id));

drop policy "本人は受け取った友達申請を読める" on public.friend_requests;
create policy "本人は受け取った友達申請を読める"
  on public.friend_requests for select
  to authenticated
  using (recipient_id = (select auth.uid()) and private.is_profile_active(requester_id));

drop policy "招待された本人とグループのメンバーは招待を読める" on public.group_invitations;
create policy "招待された本人とグループのメンバーは招待を読める"
  on public.group_invitations for select
  to authenticated
  using (
    (
      invitee_id = (select auth.uid())
      and private.is_profile_active(inviter_id)
      and private.is_profile_active(invitee_id)
    )
    or (
      public.is_group_member(group_id)
      and private.is_profile_active(inviter_id)
      and private.is_profile_active(invitee_id)
    )
  );

-- 公開 ID 検索。
create or replace function public.find_profile_by_public_id(p_public_id text)
returns table (id uuid, public_id text, display_name text, avatar_config jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.public_id, p.display_name, p.avatar_config
  from public.profiles p
  where (select auth.uid()) is not null
    and p.public_id = p_public_id
    and p.deletion_requested_at is null;
$$;

-- 友達の友達候補。
create or replace function public.group_fof_candidates(p_group_id uuid)
returns table (
  user_id uuid,
  public_id text,
  display_name text,
  avatar_config jsonb,
  mutual_friend_ids uuid[],
  invited boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;

  return query
  select
    p.id,
    p.public_id,
    p.display_name,
    p.avatar_config,
    array_agg(m.user_id order by m.user_id),
    exists (
      select 1 from public.group_invitations i
      where i.group_id = p_group_id and i.invitee_id = p.id and i.status = 'pending'
    )
  from public.group_members m
  join public.profiles member_profile
    on member_profile.id = m.user_id
    and member_profile.deletion_requested_at is null
  join public.friendships f on f.user_id = m.user_id
  join public.profiles p on p.id = f.friend_id
  where m.group_id = p_group_id
    and p.discoverable
    and p.deletion_requested_at is null
    and not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = p.id
    )
    and not exists (
      select 1 from public.group_candidate_dismissals d
      where d.group_id = p_group_id and d.candidate_user_id = p.id
    )
  group by p.id, p.public_id, p.display_name, p.avatar_config
  order by count(*) desc, p.id;
end;
$$;

-- 送信済み友達申請に表示する相手。
create or replace function public.my_sent_friend_requests()
returns table (
  id uuid,
  recipient_id uuid,
  public_id text,
  display_name text,
  avatar_config jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.recipient_id, p.public_id, p.display_name, p.avatar_config, r.created_at
  from public.friend_requests r
  join public.profiles p on p.id = r.recipient_id
  where r.requester_id = (select auth.uid())
    and r.status in ('pending', 'rejected')
    and p.deletion_requested_at is null
    and not exists (
      select 1 from public.friendships f
      where f.user_id = r.requester_id and f.friend_id = r.recipient_id
    )
  order by r.created_at desc;
$$;

-- 非表示にした友達の友達の候補。申請中の人は出さない。
create or replace function public.group_dismissed_candidates(p_group_id uuid)
returns table (
  user_id uuid,
  public_id text,
  display_name text,
  avatar_config jsonb,
  dismissed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;

  return query
  select p.id, p.public_id, p.display_name, p.avatar_config, d.created_at
  from public.group_candidate_dismissals d
  join public.profiles p on p.id = d.candidate_user_id
  where d.group_id = p_group_id
    and p.discoverable
    and p.deletion_requested_at is null
    and exists (
      select 1
      from public.group_members m
      join public.friendships f on f.user_id = m.user_id
      where m.group_id = p_group_id
        and f.friend_id = p.id
    )
    and not exists (
      select 1 from public.group_members gm
      where gm.group_id = p_group_id and gm.user_id = p.id
    )
  order by d.created_at desc, p.id;
end;
$$;

-- グループへの招待。申請中の人には送れない（一覧に出ないので、送れても招待した側から見えなくなる）。
create or replace function public.send_group_invitation(p_group_id uuid, p_invitee_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_invitation_id uuid;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;

  -- 同じグループへの招待の送信・承認と、メンバーの脱退を1つずつ順番に実行させる
  -- （同時に送ると、両方が pending なしと判断して片方が一意制約違反になるため）
  -- ロックを取ってから、メンバーか・招待済みかを確かめる
  perform private.lock_group(p_group_id);

  if not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;
  if exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_invitee_id
  ) then
    raise exception 'already a member';
  end if;

  -- 送れるのは、自分の友達か、メンバーの誰かの友達で discoverable な人だけ。削除を申請中の人には送れない
  if not private.is_profile_active(p_invitee_id) or not (
    exists (
      select 1 from public.friendships
      where user_id = v_user_id and friend_id = p_invitee_id
    )
    or exists (
      select 1
      from public.friendships f
      join public.group_members m on m.user_id = f.user_id
      join public.profiles p on p.id = f.friend_id
      where m.group_id = p_group_id
        and f.friend_id = p_invitee_id
        and p.discoverable
    )
  ) then
    raise exception 'cannot invite this user';
  end if;

  select id into v_invitation_id
  from public.group_invitations
  where group_id = p_group_id
    and invitee_id = p_invitee_id
    and status = 'pending';

  if v_invitation_id is not null then
    return v_invitation_id;
  end if;

  insert into public.group_invitations (group_id, inviter_id, invitee_id)
  values (p_group_id, v_user_id, p_invitee_id)
  returning id into v_invitation_id;

  return v_invitation_id;
end;
$$;

-- 現在地のプロフィールが申請中なら島も非表示にする。
create or replace function private.can_view_presence_of(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_profile_active(p_user_id)
    and private.presence_history_visible_since(p_user_id) is not null;
$$;

create or replace function private.presence_history_visible_since(p_user_id uuid)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_viewer_id uuid := (select auth.uid());
  v_share_presence boolean;
  v_share_presence_since timestamptz;
  v_together_since timestamptz;
  v_group_since timestamptz;
begin
  if v_viewer_id is null or not private.is_profile_active(p_user_id) then
    return null;
  end if;
  if p_user_id = v_viewer_id then
    return '-infinity'::timestamptz;
  end if;

  select f.share_presence, f.share_presence_since
  into v_share_presence, v_share_presence_since
  from public.friendships f
  where f.user_id = p_user_id and f.friend_id = v_viewer_id;

  if found then
    return case when v_share_presence then v_share_presence_since end;
  end if;

  select min(greatest(me.joined_at, other.joined_at))
  into v_together_since
  from public.group_members me
  join public.group_members other on other.group_id = me.group_id
  where me.user_id = v_viewer_id and other.user_id = p_user_id;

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

-- 本人だけが申請・取り消しできる。プロフィール列を直接更新する権限は付けない。
create function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_requested_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;

  update public.profiles
  set deletion_requested_at = coalesce(deletion_requested_at, now())
  where id = v_user_id
  returning deletion_requested_at into v_requested_at;

  if v_requested_at is null then
    raise exception 'profile not found';
  end if;
  return v_requested_at;
end;
$$;

create function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;

  update public.profiles
  set deletion_requested_at = null
  where id = v_user_id
    and deletion_requested_at > now() - interval '30 days';

  if not found then
    raise exception 'account deletion is no longer cancellable';
  end if;
end;
$$;

revoke execute on function public.request_account_deletion() from public, anon;
revoke execute on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- pg_cron は既存マイグレーションで有効化済み。定期実行は Edge Function 経由で Auth と Storage も消す。
-- ホストへ反映する前に Vault に project_url / service_role_key を登録する（docs/SETUP.md の 6-7）。
create extension if not exists supabase_vault with schema vault;
create extension if not exists pg_net with schema extensions;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'delete-expired-accounts') then
    perform cron.unschedule((select jobid from cron.job where jobname = 'delete-expired-accounts'));
  end if;
end;
$$;

select cron.schedule(
  'delete-expired-accounts',
  '0 3 * * *',
  $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
        || '/functions/v1/delete-expired-accounts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
      ),
      body := '{}'::jsonb
    );
  $$
);
