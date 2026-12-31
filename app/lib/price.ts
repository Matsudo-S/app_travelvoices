export const PRICE_OPTIONS = Array.from({ length: 21 }, (_, i) => i * 50)

export function isValidPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 0 && price <= 1000 && price % 50 === 0
}

export function formatPrice(price: number): string {
  return price === 0 ? '無料' : `${price.toLocaleString('ja-JP')}円`
}

// 作者サブスク月額: 50〜1000円は50円刻み、1000円超は100円刻みで3000円まで
export const SUBSCRIPTION_PRICE_OPTIONS = [
  ...Array.from({ length: 20 }, (_, i) => (i + 1) * 50),
  ...Array.from({ length: 20 }, (_, i) => 1100 + i * 100),
]

export function isValidSubscriptionPrice(price: number): boolean {
  return SUBSCRIPTION_PRICE_OPTIONS.includes(price)
}

// 有料会員（プラットフォーム全体）の月額。個人サブスク上限3000円より上に設定
export const PREMIUM_MEMBERSHIP_PRICE = 5000
