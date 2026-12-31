-- 有料級記事: 行程・スポット・ポイント・画像・費用
-- 概要（時期・泊数・行き先）は公開。詳細（ポイント全文・行程・スポット・画像・費用・本文）は
-- 列権限で公開selectから外し、RPC get_post_content 経由でのみ取得できる。
-- 有料記事の未購入者にはポイントの先頭2件だけを返す。

alter table public.post add column if not exists travel_year_month text;
alter table public.post add column if not exists nights integer;
alter table public.post add column if not exists destination text;
alter table public.post add column if not exists highlights text[] not null default '{}';
alter table public.post add column if not exists itinerary jsonb not null default '[]'::jsonb;
alter table public.post add column if not exists spots jsonb not null default '[]'::jsonb;
alter table public.post add column if not exists image_urls text[] not null default '{}';
alter table public.post add column if not exists total_cost integer;

-- 概要列だけ公開selectを許可（詳細列は許可しない）
grant select (travel_year_month, nights, destination)
  on public.post to anon, authenticated;

-- 記事画像用バケット（公開読み取り、書き込みは本人のフォルダのみ）
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Post images are publicly readable" on storage.objects;
create policy "Post images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-images');

drop policy if exists "Users can upload own post images" on storage.objects;
create policy "Users can upload own post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (owner is null or owner = auth.uid())
    and split_part(name, '/', 1)::uuid = auth.uid()
  );

drop policy if exists "Users can update own post images" on storage.objects;
create policy "Users can update own post images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and split_part(name, '/', 1)::uuid = auth.uid()
  );

drop policy if exists "Users can delete own post images" on storage.objects;
create policy "Users can delete own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and split_part(name, '/', 1)::uuid = auth.uid()
  );

-- 記事コンテンツ取得RPC（無料・作者・購入済みは全部、未購入者はポイント先頭2件のみ）
create or replace function public.get_post_content(p_post_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v record;
  v_can_read boolean;
begin
  select body, price, author_id, highlights, itinerary, spots, image_urls, total_cost
    into v
  from public.post where id::text = p_post_id;
  if not found then return null; end if;

  v_can_read := v.price = 0
    or v.author_id = auth.uid()
    or (auth.uid() is not null and exists (
      select 1 from public.purchases
      where user_id = auth.uid() and post_id::text = p_post_id
    ));

  if v_can_read then
    return jsonb_build_object(
      'can_read', true,
      'body', v.body,
      'highlights', to_jsonb(coalesce(v.highlights, '{}'::text[])),
      'itinerary', coalesce(v.itinerary, '[]'::jsonb),
      'spots', coalesce(v.spots, '[]'::jsonb),
      'image_urls', to_jsonb(coalesce(v.image_urls, '{}'::text[])),
      'total_cost', v.total_cost
    );
  end if;

  return jsonb_build_object(
    'can_read', false,
    'body', null,
    'highlights', to_jsonb(coalesce(v.highlights[1:2], '{}'::text[])),
    'itinerary', '[]'::jsonb,
    'spots', '[]'::jsonb,
    'image_urls', '[]'::jsonb,
    'total_cost', null
  );
end;
$$;
revoke all on function public.get_post_content(text) from public;
grant execute on function public.get_post_content(text) to anon, authenticated;
