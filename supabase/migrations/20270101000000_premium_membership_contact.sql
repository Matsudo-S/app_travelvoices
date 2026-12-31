-- 有料会員（プラットフォーム全体・月額5000円）とお問い合わせ保存
-- 冪等: 何度実行してもよい

create table if not exists public.platform_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_subscription_id text not null unique,
  stripe_customer_id text,
  status text not null default 'incomplete',
  price integer not null default 5000 check (price > 0),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists platform_memberships_user_idx on public.platform_memberships (user_id);

alter table public.platform_memberships enable row level security;
drop policy if exists "Memberships are viewable by owner" on public.platform_memberships;
create policy "Memberships are viewable by owner" on public.platform_memberships
  for select to authenticated
  using (user_id = auth.uid());
grant select on public.platform_memberships to authenticated;
revoke insert, update, delete on public.platform_memberships from anon, authenticated;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  category text not null check (category in ('technical', 'payment', 'account', 'content', 'other')),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);

-- お問い合わせはサーバー（service role）経由でのみ保存し、一般ユーザーからは読めない
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
