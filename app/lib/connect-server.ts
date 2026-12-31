import type Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase/service'
import type { ConnectAccountState } from '@/lib/connect'

// サーバー専用。profiles の Connect 列は公開select対象外のため service role で読む。
export async function getConnectState(userId: string): Promise<ConnectAccountState | null> {
  const service = createServiceClient()
  if (!service) return null
  const { data } = await service
    .from('profiles')
    .select('stripe_connect_account_id, stripe_charges_enabled, stripe_payouts_enabled, stripe_details_submitted')
    .eq('user_id', userId)
    .maybeSingle()
  if (!data) return null
  return {
    accountId: data.stripe_connect_account_id ?? null,
    chargesEnabled: data.stripe_charges_enabled ?? false,
    payoutsEnabled: data.stripe_payouts_enabled ?? false,
    detailsSubmitted: data.stripe_details_submitted ?? false,
  }
}

export async function saveConnectState(userId: string, account: Stripe.Account): Promise<void> {
  const service = createServiceClient()
  if (!service) return
  await service
    .from('profiles')
    .update({
      stripe_connect_account_id: account.id,
      stripe_charges_enabled: account.charges_enabled ?? false,
      stripe_payouts_enabled: account.payouts_enabled ?? false,
      stripe_details_submitted: account.details_submitted ?? false,
    })
    .eq('user_id', userId)
}

// account.updated webhook 用。アカウントIDから作者を引いて状態を同期する。
export async function syncConnectAccount(account: Stripe.Account): Promise<void> {
  const service = createServiceClient()
  if (!service) return
  await service
    .from('profiles')
    .update({
      stripe_charges_enabled: account.charges_enabled ?? false,
      stripe_payouts_enabled: account.payouts_enabled ?? false,
      stripe_details_submitted: account.details_submitted ?? false,
    })
    .eq('stripe_connect_account_id', account.id)
}

// Stripe側の最新状態を取得してDBへ同期し、最新状態を返す。
export async function refreshConnectState(
  stripe: Stripe,
  userId: string
): Promise<ConnectAccountState | null> {
  const state = await getConnectState(userId)
  if (!state?.accountId) return state
  const account = await stripe.accounts.retrieve(state.accountId).catch(() => null)
  if (!account) return state
  await saveConnectState(userId, account)
  return {
    accountId: account.id,
    chargesEnabled: account.charges_enabled ?? false,
    payoutsEnabled: account.payouts_enabled ?? false,
    detailsSubmitted: account.details_submitted ?? false,
  }
}
