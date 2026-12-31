-- travelvoices: 価格設定の変更
-- Supabase SQL Editor でそのまま実行できます。冪等です。
--
-- 新価格:
--   個別記事        0〜500円、50円刻み（0円=無料）
--   作者サブスク    月額100〜1000円、50円刻み
--   有料会員        月額1980円
--
-- 既存の記事・購読・加入の価格は変更しない。
-- 制約は NOT VALID で付けるため、既存行（改定前の価格）はそのまま残り、
-- 新規登録・価格変更のときだけ新価格の範囲が強制される。

-- 個別記事
alter table public.post drop constraint if exists post_price_range;
alter table public.post add constraint post_price_range
  check (price >= 0 and price <= 500 and price % 50 = 0) not valid;

-- 作者サブスクの月額設定
alter table public.profiles drop constraint if exists profiles_subscription_price_valid;
alter table public.profiles add constraint profiles_subscription_price_valid
  check (
    subscription_price is null
    or (subscription_price between 100 and 1000 and subscription_price % 50 = 0)
  ) not valid;

-- 有料会員の月額（既存加入行の price はそのまま）
alter table public.platform_memberships
  alter column price set default 1980;
