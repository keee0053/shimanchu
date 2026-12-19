-- 島の更新元を user_presence に残す（#239 / #71）
--
-- #71 で、家・学校の出入りをジオフェンスでバックグラウンドでも反映する。ジオフェンスは「入った・出た」のときしか
-- 知らせないので、アプリを閉じて家にずっといる人は、表示する側の「1時間更新がなければ漂流」（#220）で漂流に見えてしまう。
-- 表示する側が、ジオフェンスで家・学校に入った人を見分けて扱いを変えられるよう、更新元を残す。
-- 読める範囲は今の行と同じ（本人と、島を公開している友達）。

alter table public.user_presence
  add column source text not null default 'app'
    constraint user_presence_source_check check (source in ('app', 'geofence'));

comment on column public.user_presence.source is
  'app: アプリを開いている間の判定 / geofence: ジオフェンスの出入り（アプリを閉じていても届く）。'
  '更新が止まったときに何時間で漂流とみなすかは、表示する側（domain）のルールで決める';

-- 本人が upsert で送れる列に足す（他人の行の書き換えは、今までどおり UPDATE ポリシーの with check で防ぐ）。
-- source は本人の申告で、本人なら 'geofence' にもできる。island_type も本人が端末で判定して送る作りなので、
-- source だけをサーバーで確かめることはしない
grant insert (source) on public.user_presence to authenticated;
grant update (source) on public.user_presence to authenticated;
