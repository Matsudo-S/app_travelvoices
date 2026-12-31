-- travelvoices: プロフィール画像が再ログインで元に戻る不具合の修正
-- Supabase SQL Editor でそのまま実行できます。冪等です。
--
-- 原因: ログイン時（auth.users の last_sign_in_at 更新）に動く既存の同期トリガーが、
-- Google のプロフィール画像（raw_user_meta_data の avatar_url）で
-- public.profiles.avatar_url を毎回上書きしていた。
-- 対策: ユーザーがアップロードした画像（avatars バケットの公開URL）が入っている行は、
-- それ以外のURL（Google画像など）への更新を受け付けないガードトリガーを付ける。
-- 初回ログイン時は avatar_url が空なので Google 画像が初期値として入る。
-- ユーザー自身が新しい画像をアップロードした場合は avatars バケットのURL同士の
-- 更新になるため、そのまま反映される。

create or replace function public.keep_uploaded_avatar()
returns trigger
language plpgsql
as $$
begin
  if old.avatar_url is not null
     and old.avatar_url like '%/storage/v1/object/public/avatars/%'
     and (new.avatar_url is null
          or new.avatar_url not like '%/storage/v1/object/public/avatars/%')
  then
    new.avatar_url := old.avatar_url;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_keep_uploaded_avatar on public.profiles;
create trigger profiles_keep_uploaded_avatar
  before update of avatar_url on public.profiles
  for each row
  execute function public.keep_uploaded_avatar();

-- すでに上書きされてしまったユーザーの復旧:
-- avatars バケットにアップロード済みファイルがあるのに avatar_url が
-- そのURLになっていない行は、最新のアップロード画像のURLに戻す。
-- （公開URLはプロジェクトURLから組み立てる。storage.objects の最新行を使う）
update public.profiles p
set avatar_url = latest.public_url
from (
  select distinct on (split_part(o.name, '/', 1))
    split_part(o.name, '/', 1) as user_id_text,
    'https://dnigwgsmoflzsbfcqskk.supabase.co/storage/v1/object/public/avatars/' || o.name as public_url
  from storage.objects o
  where o.bucket_id = 'avatars'
  order by split_part(o.name, '/', 1), o.created_at desc
) latest
where p.user_id::text = latest.user_id_text
  and (p.avatar_url is null
       or p.avatar_url not like '%/storage/v1/object/public/avatars/%');
