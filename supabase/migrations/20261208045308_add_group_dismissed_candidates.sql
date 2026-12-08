-- 非表示にした「友達の友達」候補の一覧（#27）
-- 非表示はグループのメンバー全員に効き、取り消せる。取り消すには、だれを非表示にしたかを名前つきで出す必要がある。
-- 非表示にした人は友達の友達で、プロフィールの RLS ではメンバーから読めないため、group_fof_candidates と同じく
-- security definer の関数で、候補に出すときと同じ項目だけを返す。

-- p_group_id で非表示にされている人（非表示にした日時が新しい順）
-- 呼べるのはグループのメンバーだけ。返すのは候補の一覧に出していたのと同じ項目（公開 ID・表示名・アバター）だけ。
-- 見せる範囲を候補より広げないよう、今も候補の条件（メンバーの誰かの友達・discoverable・まだメンバーでない）に
-- 当てはまる人だけを返す（非表示にしたあとに discoverable をオフにした人などの名前は出さない）
create function public.group_dismissed_candidates(p_group_id uuid)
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

revoke execute on function public.group_dismissed_candidates(uuid) from public, anon;
grant execute on function public.group_dismissed_candidates(uuid) to authenticated;
