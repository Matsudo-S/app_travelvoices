import type Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase/service'
import type { ConnectAccountState } from '@/lib/connect'

// サーバー専用。profiles の Connect 列は公開select対象外のため service role で読む。

export type ConnectDbErrorKind = 'schema_missing' | 'service_unavailable' | 'db_error'

export class ConnectDbError extends Error {
  constructor(public kind: ConnectDbErrorKind, public code?: string) {
    super(kind)
  }
}

// stripe_connect.sql 未実行（列なし）や PostgREST スキーマキャッシュ未更新を判別する。
function classifyDbError(error: { code?: string; message?: string } | null): ConnectDbErrorKind {
  const text = `${error?.code ?? ''} ${error?.message ?? ''}`
  if (/42703|PGRST204|stripe_connect_account_id|stripe_charges_enabled|stripe_payouts_enabled|stripe_details_submitted/.test(text)) {
    return 'schema_missing'
  }
  return 'db_error'
}

function logDbError(op: string, error: { code?: string; message?: string } | null) {
  if (!error) return
  const kind = classifyDbError(error)
  console.error(
    `[connect] ${op} failed: kind=${kind} code=${error.code ?? 'unknown'}` +
      (kind === 'schema_missing' ? ' hint=run stripe_connect.sql in Supabase SQL Editor' : '')
  )
}

export async function getConnectState(userId: string): Promise<ConnectAccountState | null> {
  const service = createServiceClient()
  if (!service) {
    console.error('[connect] getConnectState skipped: kind=service_unavailable hint=SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is not set')
    return null
  }
  const { data, error } = await service
    .from('profiles')
    .select('stripe_connect_account_id, stripe_charges_enabled, stripe_payouts_enabled, stripe_details_submitted')
    .eq('user_id', userId)
    .maybeSingle()
  logDbError('getConnectState', error)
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
  if (!service) {
    console.error('[connect] saveConnectState skipped: kind=service_unavailable')
    return
  }
  const { error } = await service
    .from('profiles')
    .update({
      stripe_connect_account_id: account.id,
      stripe_charges_enabled: account.charges_enabled ?? false,
      stripe_payouts_enabled: account.payouts_enabled ?? false,
      stripe_details_submitted: account.details_submitted ?? false,
    })
    .eq('user_id', userId)
  logDbError('saveConnectState', error)
  if (error) throw new ConnectDbError(classifyDbError(error), error.code)
}

// account.updated webhook 用。アカウントIDから作者を引いて状態を同期する。
export async function syncConnectAccount(account: Stripe.Account): Promise<void> {
  const service = createServiceClient()
  if (!service) return
  const { error } = await service
    .from('profiles')
    .update({
      stripe_charges_enabled: account.charges_enabled ?? false,
      stripe_payouts_enabled: account.payouts_enabled ?? false,
      stripe_details_submitted: account.details_submitted ?? false,
    })
    .eq('stripe_connect_account_id', account.id)
  logDbError('syncConnectAccount', error)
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
    requirementsCurrentlyDue: account.requirements?.currently_due ?? null,
    requirementsDisabledReason: account.requirements?.disabled_reason ?? null,
  }
}

// 受け取り設定の開始時用。DB側の問題を握りつぶさず分類して投げる。
export async function getConnectStateStrict(userId: string): Promise<ConnectAccountState | null> {
  const service = createServiceClient()
  if (!service) throw new ConnectDbError('service_unavailable')
  const { data, error } = await service
    .from('profiles')
    .select('stripe_connect_account_id, stripe_charges_enabled, stripe_payouts_enabled, stripe_details_submitted')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) {
    logDbError('getConnectStateStrict', error)
    throw new ConnectDbError(classifyDbError(error), error.code)
  }
  if (!data) return null
  return {
    accountId: data.stripe_connect_account_id ?? null,
    chargesEnabled: data.stripe_charges_enabled ?? false,
    payoutsEnabled: data.stripe_payouts_enabled ?? false,
    detailsSubmitted: data.stripe_details_submitted ?? false,
  }
}
