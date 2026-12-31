// Stripe Connect による売上分配。
// 作者取り分80%、手数料合計20%（Stripe決済手数料込み。運営取り分は約16.4%）。
export const PLATFORM_FEE_RATE = 0.2
export const AUTHOR_SHARE_RATE = 0.8

// application_fee_amount。価格は50円刻みのため20%は整数になるが、
// 端数が出る場合は切り捨て（作者取り分が80%を下回らないようにする）。
export function applicationFeeAmount(price: number): number {
  return Math.floor(price * PLATFORM_FEE_RATE)
}

export type ConnectStatus = 'not_started' | 'pending' | 'enabled'

export interface ConnectAccountState {
  accountId: string | null
  chargesEnabled: boolean
  payoutsEnabled: boolean
  detailsSubmitted: boolean
}

export function deriveConnectStatus(state: ConnectAccountState | null): ConnectStatus {
  if (!state?.accountId) return 'not_started'
  if (state.chargesEnabled && state.payoutsEnabled) return 'enabled'
  return 'pending'
}

export function isConnectEnabled(state: ConnectAccountState | null): boolean {
  return deriveConnectStatus(state) === 'enabled'
}
