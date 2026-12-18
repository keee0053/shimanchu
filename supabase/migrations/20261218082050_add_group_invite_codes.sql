-- 招待コードでグループに参加申請できるようにする（#185 / #182）
--
-- ・招待コードは島（グループ）ごとに1つ・期限なし・再発行すると古いコードは即無効になる。
-- ・形は英大文字と数字の8文字（0/O・1/I/L を除く31文字。DB にはハイフンなしで保存）。
-- ・メンバーではない人がコードを入れると参加申請（pending）になり、メンバーの誰かが承認すると参加できる。
-- ・書き込みはすべて security definer の RPC で行い、クライアントからの直接 INSERT / UPDATE / DELETE は禁止する。
-- ・存在しないコードの試行は1時間10回までに制限し、当てずっぽうの探索を防ぐ。

create extension if not exists pgcrypto with schema extensions;

-- グループの招待コード（1グループ1行）
create table public.group_invite_codes (
  group_id uuid primary key references public.groups (id) on delete cascade,
  code text not null unique
    check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.group_invite_codes is 'グループごとの招待コード（8文字・ハイフンなし・0/O/1/I/L 除外）';
comment on column public.group_invite_codes.code is '正規化済みの招待コード（例: ABCD2345。表示時にハイフンを挟む）';

create trigger group_invite_codes_set_updated_at
  before update on public.group_invite_codes
  for each row execute function public.set_updated_at();

alter table public.group_invite_codes enable row level security;

revoke all on public.group_invite_codes from anon, authenticated;
grant select on public.group_invite_codes to authenticated;

create policy "グループのメンバーは招待コードを読める"
  on public.group_invite_codes for select
  to authenticated
  using (public.is_group_member(group_id));

-- 招待コードによるグループ参加申請
create table public.group_join_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check ((status = 'pending') = (responded_at is null))
);

comment on table public.group_join_requests is '招待コードによるグループへの参加申請';
comment on column public.group_join_requests.responded_at is '承認・却下・取り消しの日時（pending の間は NULL）';

-- 同じグループへの pending の参加申請は1人1件だけ
create unique index group_join_requests_one_pending
  on public.group_join_requests (group_id, requester_id)
  where status = 'pending';

create index group_join_requests_group_pending_idx
  on public.group_join_requests (group_id, created_at desc)
  where status = 'pending';

create index group_join_requests_requester_pending_idx
  on public.group_join_requests (requester_id, created_at desc)
  where status = 'pending';

alter table public.group_join_requests enable row level security;

revoke all on public.group_join_requests from anon, authenticated;
grant select on public.group_join_requests to authenticated;

-- 読み取り: 申請した本人とグループのメンバーだけ。アカウント削除申請中の人は返さない
create policy "申請した本人とグループのメンバーは参加申請を読める"
  on public.group_join_requests for select
  to authenticated
  using (
    (
      requester_id = (select auth.uid())
      and private.is_profile_active(requester_id)
    )
    or (
      public.is_group_member(group_id)
      and private.is_profile_active(requester_id)
    )
  );

-- 存在しない招待コードの試行回数を数えるテーブル（クライアントからは直接見えない）
create table private.group_invite_code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index group_invite_code_attempts_user_time_idx
  on private.group_invite_code_attempts (user_id, attempted_at desc);

create index group_invite_code_attempts_time_idx
  on private.group_invite_code_attempts (attempted_at);

-- security definer の関数からだけ使うためポリシーは作らない
alter table private.group_invite_code_attempts enable row level security;

revoke all on private.group_invite_code_attempts from public, anon, authenticated;

-- 偏りのないランダムな8文字の招待コードを生成する（0/O/1/I/L 除外・31文字）
-- 31 * 8 = 248 未満のバイトだけを使い、剰余の偏りを防ぐ
create function private.generate_group_invite_code()
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text := '';
  v_bytes bytea;
  v_idx integer;
  v_byte integer;
begin
  while char_length(v_code) < 8 loop
    v_bytes := extensions.gen_random_bytes(16);
    for v_idx in 0..15 loop
      v_byte := get_byte(v_bytes, v_idx);
      if v_byte < 248 then
        v_code := v_code || substr(v_alphabet, (v_byte % 31) + 1, 1);
        exit when char_length(v_code) = 8;
      end if;
    end loop;
  end loop;
  return v_code;
end;
$$;

revoke execute on function private.generate_group_invite_code() from public, anon, authenticated;

-- グループの招待コードを取得する（なければ作成して返す）
create function public.get_group_invite_code(p_group_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_code text;
  v_attempt integer;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  perform private.lock_group(p_group_id);

  if not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;

  select c.code into v_code
  from public.group_invite_codes c
  where c.group_id = p_group_id;

  if v_code is not null then
    return v_code;
  end if;

  for v_attempt in 1..20 loop
    v_code := private.generate_group_invite_code();
    begin
      insert into public.group_invite_codes (group_id, code)
      values (p_group_id, v_code);
      return v_code;
    exception
      when unique_violation then
        -- 他のグループとコードが偶然重なった場合はやり直す
        null;
    end;
  end loop;

  raise exception 'failed to generate invite code';
end;
$$;

-- グループの招待コードを作り直す（古いコードは即座に使えなくなり、古いコードで届いていた pending の参加申請も取り消す）
create function public.regenerate_group_invite_code(p_group_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_old_code text;
  v_new_code text;
  v_attempt integer;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  perform private.lock_group(p_group_id);

  if not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;

  select c.code into v_old_code
  from public.group_invite_codes c
  where c.group_id = p_group_id;

  for v_attempt in 1..20 loop
    v_new_code := private.generate_group_invite_code();
    if v_old_code is not null and v_new_code = v_old_code then
      continue;
    end if;

    begin
      insert into public.group_invite_codes (group_id, code)
      values (p_group_id, v_new_code)
      on conflict (group_id) do update
        set code = excluded.code;

      -- 古いコードの漏洩対策として、作り直し時点で残っている pending の参加申請を取り消す
      update public.group_join_requests
      set status = 'cancelled', responded_at = now()
      where group_id = p_group_id
        and status = 'pending';

      return v_new_code;
    exception
      when unique_violation then
        -- 他のグループとコードが偶然重なった場合はやり直す
        null;
    end;
  end loop;

  raise exception 'failed to generate invite code';
end;
$$;

-- 招待コードで参加申請を送る
-- status: 'requested' | 'invalid_code' | 'already_member' | 'already_requested' | 'rate_limited'
create function public.request_to_join_group_by_code(p_code text)
returns table (
  status text,
  request_id uuid,
  group_id uuid,
  group_name text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_max_failed_attempts constant integer := 10;
  v_recent_attempts integer;
  v_normalized text;
  v_group_id uuid;
  v_group_name text;
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  -- 同一ユーザーの並列呼び出しで回数上限をすり抜けられないように直列化する
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('group_invite_code_attempt'),
    pg_catalog.hashtext(v_user_id::text)
  );

  -- 1時間より前の試行履歴をまとめて掃除してから、直近1時間の自分の失敗回数を数える
  delete from private.group_invite_code_attempts a
  where a.attempted_at <= now() - interval '1 hour';

  select count(*) into v_recent_attempts
  from private.group_invite_code_attempts a
  where a.user_id = v_user_id
    and a.attempted_at > now() - interval '1 hour';

  if v_recent_attempts >= v_max_failed_attempts then
    return query select 'rate_limited'::text, null::uuid, null::uuid, null::text;
    return;
  end if;

  -- 全角英数字を半角へ変換して大文字化し、空白・ハイフン類を取り除いて正規化する
  v_normalized := regexp_replace(
    upper(
      translate(
        coalesce(p_code, ''),
        'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ０１２３４５６７８９',
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
      )
    ),
    '[\s‐‑–—−ー－-]+',
    '',
    'g'
  );

  -- 形式そのものが正しくない入力ミスは DB 探索にならないため失敗回数に数えない
  if v_normalized !~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$' then
    return query select 'invalid_code'::text, null::uuid, null::uuid, null::text;
    return;
  end if;

  select c.group_id into v_group_id
  from public.group_invite_codes c
  where c.code = v_normalized;

  if v_group_id is null then
    insert into private.group_invite_code_attempts (user_id) values (v_user_id);
    return query select 'invalid_code'::text, null::uuid, null::uuid, null::text;
    return;
  end if;

  -- グループの削除・コード再発行・参加処理との競合を防ぐためグループをロックして再確認する
  perform private.lock_group(v_group_id);

  select g.name into v_group_name
  from public.groups g
  join public.group_invite_codes c on c.group_id = g.id
  where g.id = v_group_id
    and c.code = v_normalized;

  if v_group_name is null then
    insert into private.group_invite_code_attempts (user_id) values (v_user_id);
    return query select 'invalid_code'::text, null::uuid, null::uuid, null::text;
    return;
  end if;

  if exists (
    select 1 from public.group_members m
    where m.group_id = v_group_id and m.user_id = v_user_id
  ) then
    return query select 'already_member'::text, null::uuid, v_group_id, v_group_name;
    return;
  end if;

  select r.id into v_request_id
  from public.group_join_requests r
  where r.group_id = v_group_id
    and r.requester_id = v_user_id
    and r.status = 'pending';

  if v_request_id is not null then
    return query select 'already_requested'::text, v_request_id, v_group_id, v_group_name;
    return;
  end if;

  insert into public.group_join_requests (group_id, requester_id)
  values (v_group_id, v_user_id)
  returning id into v_request_id;

  return query select 'requested'::text, v_request_id, v_group_id, v_group_name;
end;
$$;

-- 自分が送った参加申請を取り消す
create function public.cancel_group_join_request(p_request_id uuid)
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

  update public.group_join_requests
  set status = 'cancelled', responded_at = now()
  where id = p_request_id
    and requester_id = v_user_id
    and status = 'pending';

  if not found then
    raise exception 'join request not found';
  end if;
end;
$$;

-- グループのメンバーが参加申請を承認してメンバーに追加する
-- 同じ人への pending のアプリ内招待があればあわせて閉じる
create function public.approve_group_join_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_group_id uuid;
  v_requester_id uuid;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  select r.group_id, r.requester_id
  into v_group_id, v_requester_id
  from public.group_join_requests r
  where r.id = p_request_id;

  if v_group_id is null then
    raise exception 'join request not found';
  end if;

  -- デッドロックを防ぐため、申請行を更新する前にグループをロックする
  perform private.lock_group(v_group_id);

  if not public.is_group_member(v_group_id) then
    raise exception 'not a member of the group';
  end if;

  -- 同時に request_account_deletion が走っても削除申請中の人がメンバーに入らないよう、profiles 行を共有ロックして確認する
  perform 1
  from public.profiles p
  where p.id = v_requester_id
    and p.deletion_requested_at is null
  for share;

  if not found then
    raise exception 'join request not found';
  end if;

  update public.group_join_requests
  set status = 'approved', responded_at = now()
  where id = p_request_id
    and status = 'pending';

  if not found then
    raise exception 'join request not found';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_requester_id, 'member')
  on conflict do nothing;

  update public.group_invitations
  set status = 'accepted', responded_at = now()
  where group_id = v_group_id
    and invitee_id = v_requester_id
    and status = 'pending';
end;
$$;

-- グループのメンバーが参加申請を却下する
create function public.reject_group_join_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_group_id uuid;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  select r.group_id into v_group_id
  from public.group_join_requests r
  where r.id = p_request_id;

  if v_group_id is null then
    raise exception 'join request not found';
  end if;

  perform private.lock_group(v_group_id);

  if not public.is_group_member(v_group_id) then
    raise exception 'not a member of the group';
  end if;

  update public.group_join_requests
  set status = 'rejected', responded_at = now()
  where id = p_request_id
    and status = 'pending';

  if not found then
    raise exception 'join request not found';
  end if;
end;
$$;

-- メンバー向け: グループに届いている pending の参加申請一覧（名前・公開 ID・アバター付き）
create function public.group_pending_join_requests(p_group_id uuid)
returns table (
  id uuid,
  requester_id uuid,
  public_id text,
  display_name text,
  avatar_config jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) or not public.is_group_member(p_group_id) then
    raise exception 'not a member of the group';
  end if;

  return query
  select
    r.id,
    r.requester_id,
    p.public_id,
    p.display_name,
    p.avatar_config,
    r.created_at
  from public.group_join_requests r
  join public.profiles p on p.id = r.requester_id
  where r.group_id = p_group_id
    and r.status = 'pending'
    and p.deletion_requested_at is null
    and not exists (
      select 1 from public.group_members m
      where m.group_id = p_group_id and m.user_id = r.requester_id
    )
  order by r.created_at desc, r.id;
end;
$$;

-- 申請した本人向け: 自分の pending の参加申請一覧（グループ名付き）
create function public.my_group_join_requests()
returns table (
  id uuid,
  group_id uuid,
  group_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.group_id, g.name, r.created_at
  from public.group_join_requests r
  join public.groups g on g.id = r.group_id
  where r.requester_id = (select auth.uid())
    and r.status = 'pending'
    and private.is_profile_active(r.requester_id)
  order by r.created_at desc, r.id;
$$;

-- アプリ内招待を承認したときも、アカウント削除申請中は弾き、同じグループへの pending の参加申請が残っていれば閉じる
create or replace function public.accept_group_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_group_id uuid;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not private.is_profile_active(v_user_id) then
    raise exception 'account deletion requested';
  end if;

  select group_id into v_group_id
  from public.group_invitations
  where id = p_invitation_id
    and invitee_id = v_user_id;

  if v_group_id is null then
    raise exception 'invitation not found';
  end if;

  perform private.lock_group(v_group_id);

  -- 同時に request_account_deletion が走っても削除申請中の人がメンバーに入らないよう共有ロックして確認する
  perform 1
  from public.profiles p
  where p.id = v_user_id
    and p.deletion_requested_at is null
  for share;

  if not found then
    raise exception 'account deletion requested';
  end if;

  update public.group_invitations
  set status = 'accepted', responded_at = now()
  where id = p_invitation_id
    and status = 'pending';

  if not found then
    raise exception 'invitation not found';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_user_id, 'member')
  on conflict do nothing;

  update public.group_join_requests
  set status = 'approved', responded_at = now()
  where group_id = v_group_id
    and requester_id = v_user_id
    and status = 'pending';
end;
$$;

-- アカウント削除申請時に、本人が送っていた pending の参加申請も取り消す
create or replace function public.request_account_deletion()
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

  update public.group_join_requests
  set status = 'cancelled', responded_at = now()
  where requester_id = v_user_id
    and status = 'pending';

  return v_requested_at;
end;
$$;

revoke execute on function public.get_group_invite_code(uuid) from public, anon;
revoke execute on function public.regenerate_group_invite_code(uuid) from public, anon;
revoke execute on function public.request_to_join_group_by_code(text) from public, anon;
revoke execute on function public.cancel_group_join_request(uuid) from public, anon;
revoke execute on function public.approve_group_join_request(uuid) from public, anon;
revoke execute on function public.reject_group_join_request(uuid) from public, anon;
revoke execute on function public.group_pending_join_requests(uuid) from public, anon;
revoke execute on function public.my_group_join_requests() from public, anon;

grant execute on function public.get_group_invite_code(uuid) to authenticated;
grant execute on function public.regenerate_group_invite_code(uuid) to authenticated;
grant execute on function public.request_to_join_group_by_code(text) to authenticated;
grant execute on function public.cancel_group_join_request(uuid) to authenticated;
grant execute on function public.approve_group_join_request(uuid) to authenticated;
grant execute on function public.reject_group_join_request(uuid) to authenticated;
grant execute on function public.group_pending_join_requests(uuid) to authenticated;
grant execute on function public.my_group_join_requests() to authenticated;
