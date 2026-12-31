export const PRICE_OPTIONS = Array.from({ length: 21 }, (_, i) => i * 50)

export function isValidPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 0 && price <= 1000 && price % 50 === 0
}

export function formatPrice(price: number): string {
  return price === 0 ? '無料' : `${price.toLocaleString('ja-JP')}円`
}
