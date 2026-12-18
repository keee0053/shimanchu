-- 友達をやめる確認が古いとき、なり直した友達関係まで消さないようにする（#155）
--
-- remove_friend は相手の ID だけで2人の友達関係を消していたため、確認を開いてから確定するまでの間に
-- 別の端末で解除・再申請・承認が済んでいると、古い確認で新しい友達関係まで消えていた。
-- 確認を開いたときの友達関係ができた日時（friendships.created_at）を受け取り、一致するときだけ消す。
--
-- 日時は、アプリ側（#181）が渡すようになるまで今のアプリからの解除が壊れないよう、省略できる（省略したときは今までどおり消す）。
-- 引数を足すと別の関数になるため、古い関数を消して作り直す。

drop function public.remove_friend(uuid);

-- 友達を解除する。自分側と相手側の2行をまとめて削除する。
-- p_created_at を渡したときは、友達関係ができた日時が一致するときだけ消し、一致しなければ friendship not found を返す。
-- アプリで JavaScript の Date を通すとミリ秒までになるため、ミリ秒までで比べる。
-- 2行は友達申請の承認で同じ文で作るので、created_at は同じ
create function public.remove_friend(p_friend_id uuid, p_created_at timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;

  delete from public.friendships
  where ((user_id = v_user_id and friend_id = p_friend_id)
      or (user_id = p_friend_id and friend_id = v_user_id))
    and (
      p_created_at is null
      or date_trunc('milliseconds', created_at) = date_trunc('milliseconds', p_created_at)
    );

  if not found then
    raise exception 'friendship not found';
  end if;
end;
$$;

revoke execute on function public.remove_friend(uuid, timestamptz) from public, anon;
grant execute on function public.remove_friend(uuid, timestamptz) to authenticated;
