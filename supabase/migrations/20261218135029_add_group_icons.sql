-- グループのアイコン画像（#197）
-- 画像は Storage のバケット group-icons に <group_id>/<ファイル名> で置き、groups.icon_path にパスを持つ。
-- 読めるのはそのグループのメンバーだけ（招待中の人には見せない）。
--   ※ groups の SELECT ポリシーにより招待中の人も icon_path 列の値自体は読めるが、Storage はメンバー限定のため
--      招待一覧画面（#198）では icon_path を参照しないこと。
-- アップロード・差し替え・削除と groups.icon_path の更新はオーナーだけ。
-- アップロード・表示・古いファイルの削除はアプリ側（#198）で行う。
-- 最後のメンバーが抜けたとき・アカウント削除の連鎖でグループが消えたときに Storage に残ったアイコンは、
-- 定期実行の delete-expired-accounts Edge Function で存在しないグループのフォルダを掃除する。

-- バケット: 非公開（URL を知っていても読めない）。端末で縮小・圧縮してから送る前提で 2MB まで
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'group-icons',
  'group-icons',
  false,
  2 * 1024 * 1024,
  array['image/jpeg', 'image/png', 'image/webp']
);

-- 読み取り: そのグループのメンバーだけ（m.group_id::text で比較し、非 UUID フォルダ名でのキャストエラーを防ぐ）
create policy "グループのメンバーはアイコン画像を読める"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'group-icons'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.group_members m
      where m.group_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  );

-- 書き込み: そのグループのオーナーだけ（直下の <group_id>/<ファイル名> のみ許可）
create policy "グループのオーナーはアイコン画像をアップロードできる"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'group-icons'
    and array_length(storage.foldername(name), 1) = 1
    and split_part(name, '/', 2) not in ('', '.', '..')
    and exists (
      select 1
      from public.group_members m
      where m.group_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
    )
  );

create policy "グループのオーナーはアイコン画像を差し替えられる"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'group-icons'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.group_members m
      where m.group_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
    )
  )
  with check (
    bucket_id = 'group-icons'
    and array_length(storage.foldername(name), 1) = 1
    and split_part(name, '/', 2) not in ('', '.', '..')
    and exists (
      select 1
      from public.group_members m
      where m.group_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
    )
  );

create policy "グループのオーナーはアイコン画像を削除できる"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'group-icons'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.group_members m
      where m.group_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
        and m.role = 'owner'
    )
  );

-- groups にアイコン画像のパスを持たせる（任意）。そのグループのフォルダ直下のファイルだけ入れられる
-- （形式のみチェックする点は profiles.image_path と同じ。ファイルが存在しない場合はアプリ側で未設定表示にフォールバックする）
alter table public.groups
  add column icon_path text
    constraint groups_icon_path_check check (
      icon_path ~ ('^' || id::text || '/[^/]+$')
      and split_part(icon_path, '/', 2) not in ('.', '..')
    );

comment on column public.groups.icon_path is 'グループのアイコン画像の Storage のパス（バケット group-icons の <group_id>/<ファイル名>）。未設定は null';

-- オーナーだけが更新できる（groups の更新ポリシーがオーナーに限っている）
grant update (icon_path) on public.groups to authenticated;
