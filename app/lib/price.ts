// 個別記事: 0〜500円、50円刻み（0円=無料）
export const PRICE_OPTIONS = Array.from({ length: 11 }, (_, i) => i * 50)

export function isValidPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 0 && price <= 500 && price % 50 === 0
}

// 価格改定前に投稿された記事（最大1000円）は、そのまま購入できるようにする
export function isPurchasablePrice(price: number): boolean {
  return Number.isInteger(price) && price > 0 && price <= 1000 && price % 50 === 0
}

export function formatPrice(price: number): string {
  return price === 0 ? '無料' : `${price.toLocaleString('ja-JP')}円`
}

// 作者サブスク月額: 100〜1000円、50円刻み
export const SUBSCRIPTION_PRICE_OPTIONS = Array.from(
  { length: 19 },
  (_, i) => 100 + i * 50
)

export function isValidSubscriptionPrice(price: number): boolean {
  return SUBSCRIPTION_PRICE_OPTIONS.includes(price)
}

// 価格改定前に設定された月額（50円、または1100〜3000円の100円刻み）は、
// 作者が変更するまでそのまま購読を受け付ける
export function isSubscribablePrice(price: number): boolean {
  return (
    isValidSubscriptionPrice(price) ||
    price === 50 ||
    (Number.isInteger(price) && price >= 1100 && price <= 3000 && price % 100 === 0)
  )
}

// 有料会員（全記事視聴）の月額
export const PREMIUM_MEMBERSHIP_PRICE = 1980
