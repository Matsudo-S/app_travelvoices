-- travelvoices: Stripe Connect（売上分配）の受け取り設定
-- Supabase SQL Editor でそのまま実行できます。冪等です。
-- 口座情報・本人確認はStripe側で保持し、自前DBにはアカウントIDと状態だけを持つ。

alter table public.profiles
  add column if not exists stripe_connect_account_id text,
  add column if not exists stripe_charges_enabled boolean not null default false,
  add column if not exists stripe_payouts_enabled boolean not null default false,
  add column if not exists stripe_details_submitted boolean not null default false;

create unique index if not exists profiles_stripe_connect_account_unique
  on public.profiles (stripe_connect_account_id)
  where stripe_connect_account_id is not null;

-- これらの列は公開selectの対象にしない（列単位grantに追加しない）。
-- 読み書きはサーバー側（service role）からのみ行う。

-- PostgRESTのスキーマキャッシュを更新する（列追加直後の認識漏れ防止）
notify pgrst, 'reload schema';
