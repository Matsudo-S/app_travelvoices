-- travelvoices: プロフィール編集（自己紹介・公開プロフィール・画像）に必要なDB設定
-- Supabase SQL Editor でそのまま実行できます。冪等です。

-- 1. 自己紹介列
alter table public.profiles
  add column if not exists bio text;

-- 文字数上限（アプリ側でも150文字に制限）
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_bio_length'
  ) then
    alter table public.profiles
      add constraint profiles_bio_length check (bio is null or char_length(bio) <= 150);
  end if;
end $$;

-- upsert の on conflict (user_id) に必要な一意制約
create unique index if not exists profiles_user_id_unique
  on public.profiles (user_id);

-- 2. RLS
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. email が公開selectで漏れないよう、列単位の権限にする
--    （公開してよい列だけ anon / authenticated に select を許可）
revoke select on public.profiles from anon, authenticated;
grant select (user_id, display_name, avatar_url, bio, created_at, updated_at)
  on public.profiles to anon, authenticated;

revoke insert, update, delete on public.profiles from anon;
-- 列単位のinsert/update権限ではupsert (insert ... on conflict do update) が
-- permission deniedになるため、書き込みはテーブル単位で許可する。
-- 行の保護はRLS (auth.uid() = user_id) が担う。selectは列単位のまま。
grant insert, update on public.profiles to authenticated;

-- 4. アバター画像バケット（公開読み取り・本人だけ書き込み）
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Authenticated users can upload avatars" on storage.objects;
create policy "Authenticated users can upload avatars"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (owner is null or owner = auth.uid())
    and split_part(name, '/', 1)::uuid = auth.uid()
  );

drop policy if exists "Authenticated users can update their avatars" on storage.objects;
create policy "Authenticated users can update their avatars"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and owner = auth.uid()
    and split_part(name, '/', 1)::uuid = auth.uid()
  )
  with check (
    bucket_id = 'avatars'
    and owner = auth.uid()
    and split_part(name, '/', 1)::uuid = auth.uid()
  );
