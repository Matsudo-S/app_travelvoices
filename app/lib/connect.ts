// Stripe Connect による売上分配。
// 作者取り分80%、手数料合計20%（Stripe決済手数料込み。運営取り分は約16.4%）。
export const PLATFORM_FEE_RATE = 0.2
export const AUTHOR_SHARE_RATE = 0.8

// application_fee_amount。価格は50円刻みのため20%は整数になるが、
// 端数が出る場合は切り捨て（作者取り分が80%を下回らないようにする）。
export function applicationFeeAmount(price: number): number {
  return Math.floor(price * PLATFORM_FEE_RATE)
}

// オンボーディングの入力を減らすための business_profile 事前入力。
// 作者全員に共通する項目だけを入れ、本人情報・口座はStripe側で入力してもらう。
// mcc 5815 = Digital Goods Media（書籍等の電子配信）。旅行記事の有料販売に最も近い。
export const CONNECT_BUSINESS_PROFILE = {
  name: 'travelvoices',
  url: 'https://app-travelvoices.vercel.app/',
  mcc: '5815',
  product_description:
    '旅行記事プラットフォーム「travelvoices」で、旅行の体験談記事を有料販売しています。読者はサイト上で記事を購入し、クレジットカードで決済します。',
} as const

export interface ConnectBusinessProfileLike {
  name?: string | null
  url?: string | null
  mcc?: string | null
  product_description?: string | null
}

// 既存アカウントの再開時用。未入力の項目だけを補完し、
// 作者が入力済みの内容は上書きしない。補完不要なら null。
export function missingBusinessProfile(
  existing: ConnectBusinessProfileLike | null | undefined
): Partial<typeof CONNECT_BUSINESS_PROFILE> | null {
  const missing: Partial<typeof CONNECT_BUSINESS_PROFILE> = {}
  if (!existing?.name) missing.name = CONNECT_BUSINESS_PROFILE.name
  if (!existing?.url) missing.url = CONNECT_BUSINESS_PROFILE.url
  if (!existing?.mcc) missing.mcc = CONNECT_BUSINESS_PROFILE.mcc
  if (!existing?.product_description) {
    missing.product_description = CONNECT_BUSINESS_PROFILE.product_description
  }
  return Object.keys(missing).length > 0 ? missing : null
}

// incomplete = まだ入力が残っている（作者の操作が必要）
// reviewing  = 入力済みでStripeの審査待ち（作者は待つだけ）
export type ConnectStatus = 'not_started' | 'incomplete' | 'reviewing' | 'enabled'

export interface ConnectAccountState {
  accountId: string | null
  chargesEnabled: boolean
  payoutsEnabled: boolean
  detailsSubmitted: boolean
  // Stripeから取得できた場合のみ。currently_due が残っていれば入力が必要。
  requirementsCurrentlyDue?: string[] | null
  requirementsDisabledReason?: string | null
}

export function deriveConnectStatus(state: ConnectAccountState | null): ConnectStatus {
  if (!state?.accountId) return 'not_started'
  if (state.chargesEnabled && state.payoutsEnabled) return 'enabled'
  if (!state.detailsSubmitted) return 'incomplete'
  // 入力は済んでいるが、追加で求められている項目が残っていれば作者の操作が必要。
  if (state.requirementsCurrentlyDue && state.requirementsCurrentlyDue.length > 0) {
    return 'incomplete'
  }
  const reason = state.requirementsDisabledReason
  if (reason && reason !== 'requirements.pending_verification') return 'incomplete'
  return 'reviewing'
}

export function isConnectEnabled(state: ConnectAccountState | null): boolean {
  return deriveConnectStatus(state) === 'enabled'
}
