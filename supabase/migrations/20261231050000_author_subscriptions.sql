-- 作者サブスクリプション: 月額価格設定・購読状態・有料記事アクセス
-- 価格: 50〜1000円は50円刻み、1000円超は100円刻みで3000円まで

alter table public.profiles add column if not exists subscription_price integer;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_subscription_price_valid'
  ) then
    alter table public.profiles add constraint profiles_subscription_price_valid
      check (
        subscription_price is null
        or (subscription_price between 50 and 1000 and subscription_price % 50 = 0)
        or (subscription_price between 1100 and 3000 and subscription_price % 100 = 0)
      );
  end if;
end $$;
grant select (subscription_price) on public.profiles to anon, authenticated;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references auth.users (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  stripe_subscription_id text not null unique,
  stripe_customer_id text,
  status text not null default 'incomplete',
  price integer not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (subscriber_id <> author_id),
  check (
    (price between 50 and 1000 and price % 50 = 0)
    or (price between 1100 and 3000 and price % 100 = 0)
  )
);
create index if not exists subscriptions_subscriber_idx on public.subscriptions (subscriber_id);
create index if not exists subscriptions_author_idx on public.subscriptions (author_id);

alter table public.subscriptions enable row level security;
drop policy if exists "Subscriptions are viewable by subscriber or author" on public.subscriptions;
create policy "Subscriptions are viewable by subscriber or author" on public.subscriptions
  for select to authenticated
  using (subscriber_id = auth.uid() or author_id = auth.uid());
grant select on public.subscriptions to authenticated;
revoke insert, update, delete on public.subscriptions from anon, authenticated;

-- 購読中なら作者の有料記事も読めるようRPCを更新
create or replace function public.get_post_body(p_post_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare v_body text; v_price integer; v_author uuid;
begin
  select body, price, author_id into v_body, v_price, v_author
  from public.post where id::text = p_post_id;
  if not found then return null; end if;
  if v_price = 0 or v_author = auth.uid() then return v_body; end if;
  if auth.uid() is not null and (
    exists (
      select 1 from public.purchases
      where user_id = auth.uid() and post_id::text = p_post_id
    )
    or exists (
      select 1 from public.subscriptions
      where subscriber_id = auth.uid() and author_id = v_author
        and status in ('active', 'trialing')
        and (current_period_end is null or current_period_end > now())
    )
  ) then return v_body; end if;
  return null;
end;
$$;
revoke all on function public.get_post_body(text) from public;
grant execute on function public.get_post_body(text) to anon, authenticated;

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
    or (auth.uid() is not null and (
      exists (
        select 1 from public.purchases
        where user_id = auth.uid() and post_id::text = p_post_id
      )
      or exists (
        select 1 from public.subscriptions
        where subscriber_id = auth.uid() and author_id = v.author_id
          and status in ('active', 'trialing')
          and (current_period_end is null or current_period_end > now())
      )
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
