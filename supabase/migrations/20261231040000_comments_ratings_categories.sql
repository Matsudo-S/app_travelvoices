-- コメント・評価・カテゴリ/都道府県・本文検索
-- 有料記事でも、概要・カテゴリ・都道府県・費用目安・評価・コメントは購入前に見える。
-- 本文そのものは検索RPCでも返さない。

alter table public.post add column if not exists categories text[] not null default '{}';
alter table public.post add column if not exists prefectures text[] not null default '{}';
grant select (categories, prefectures) on public.post to anon, authenticated;

-- comments / ratings（post_idの型は post.id に合わせる）
do $$
declare id_type text;
begin
  select data_type into id_type from information_schema.columns
  where table_schema = 'public' and table_name = 'post' and column_name = 'id';
  execute format($f$
    create table if not exists public.comments (
      id uuid primary key default gen_random_uuid(),
      post_id %s not null references public.post(id) on delete cascade,
      user_id uuid not null references auth.users(id) on delete cascade,
      body text not null check (char_length(body) between 1 and 1000),
      created_at timestamptz not null default now()
    )$f$, id_type);
  execute format($f$
    create table if not exists public.ratings (
      post_id %s not null references public.post(id) on delete cascade,
      user_id uuid not null references auth.users(id) on delete cascade,
      score numeric not null check (score >= 0 and score <= 5 and score * 2 = floor(score * 2)),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (post_id, user_id)
    )$f$, id_type);
end $$;

alter table public.comments enable row level security;
alter table public.ratings enable row level security;

drop policy if exists "Comments are viewable by everyone" on public.comments;
create policy "Comments are viewable by everyone" on public.comments
  for select using (true);
drop policy if exists "Users can insert own comments" on public.comments;
create policy "Users can insert own comments" on public.comments
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can delete own comments" on public.comments;
create policy "Users can delete own comments" on public.comments
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Ratings are viewable by everyone" on public.ratings;
create policy "Ratings are viewable by everyone" on public.ratings
  for select using (true);
drop policy if exists "Users can insert own ratings" on public.ratings;
create policy "Users can insert own ratings" on public.ratings
  for insert to authenticated with check (
    user_id = auth.uid()
    and not exists (select 1 from public.post p where p.id = post_id and p.author_id = auth.uid())
  );
drop policy if exists "Users can update own ratings" on public.ratings;
create policy "Users can update own ratings" on public.ratings
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and not exists (select 1 from public.post p where p.id = post_id and p.author_id = auth.uid())
  );
drop policy if exists "Users can delete own ratings" on public.ratings;
create policy "Users can delete own ratings" on public.ratings
  for delete to authenticated using (user_id = auth.uid());

grant select on public.comments, public.ratings to anon, authenticated;
grant insert, delete on public.comments to authenticated;
grant insert, update, delete on public.ratings to authenticated;
revoke insert, update, delete on public.comments, public.ratings from anon;

-- 費用の目安は購入判断の参考として購入前にも返すよう get_post_content を更新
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
    'total_cost', v.total_cost
  );
end;
$$;
revoke all on function public.get_post_content(text) from public;
grant execute on function public.get_post_content(text) to anon, authenticated;

-- 記事検索RPC: タイトル・説明・本文（有料含む）で検索し、公開情報だけ返す
create or replace function public.search_posts(
  p_keyword text default '',
  p_category text default '',
  p_prefecture text default ''
)
returns table (
  id text,
  title text,
  description text,
  price integer,
  created_at timestamptz,
  author_id uuid,
  categories text[],
  prefectures text[],
  travel_year_month text,
  nights integer,
  destination text,
  rating_avg numeric,
  rating_count bigint
)
language sql
security definer
set search_path = public
stable
as $$
  select
    p.id::text, p.title, p.description, p.price, p.created_at, p.author_id,
    coalesce(p.categories, '{}'::text[]), coalesce(p.prefectures, '{}'::text[]),
    p.travel_year_month, p.nights, p.destination,
    (select round(avg(r.score), 1) from public.ratings r where r.post_id = p.id),
    (select count(*) from public.ratings r where r.post_id = p.id)
  from public.post p
  where
    (coalesce(trim(p_keyword), '') = ''
      or p.title ilike '%' || replace(replace(replace(trim(p_keyword), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or coalesce(p.description, '') ilike '%' || replace(replace(replace(trim(p_keyword), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or coalesce(p.body, '') ilike '%' || replace(replace(replace(trim(p_keyword), '\', '\\'), '%', '\%'), '_', '\_') || '%')
    and (coalesce(trim(p_category), '') = ''
      or coalesce(p.categories, '{}'::text[]) && string_to_array(trim(p_category), ','))
    and (coalesce(trim(p_prefecture), '') = ''
      or coalesce(p.prefectures, '{}'::text[]) && string_to_array(trim(p_prefecture), ','))
  order by p.created_at desc
  limit 50;
$$;
revoke all on function public.search_posts(text, text, text) from public;
grant execute on function public.search_posts(text, text, text) to anon, authenticated;
