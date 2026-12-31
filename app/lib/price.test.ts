import { PRICE_OPTIONS, isValidPrice, formatPrice, SUBSCRIPTION_PRICE_OPTIONS, isValidSubscriptionPrice } from './price'

describe('price', () => {
  it('選択肢は0から1000まで50円単位', () => {
    expect(PRICE_OPTIONS[0]).toBe(0)
    expect(PRICE_OPTIONS[PRICE_OPTIONS.length - 1]).toBe(1000)
    expect(PRICE_OPTIONS).toHaveLength(21)
  })
  it('バリデーション', () => {
    expect(isValidPrice(0)).toBe(true)
    expect(isValidPrice(500)).toBe(true)
    expect(isValidPrice(1000)).toBe(true)
    expect(isValidPrice(30)).toBe(false)
    expect(isValidPrice(1050)).toBe(false)
    expect(isValidPrice(-50)).toBe(false)
  })
  it('サブスク価格は50〜1000円が50円刻み、1000円超は100円刻みで3000円まで', () => {
    expect(SUBSCRIPTION_PRICE_OPTIONS[0]).toBe(50)
    expect(SUBSCRIPTION_PRICE_OPTIONS).toContain(1000)
    expect(SUBSCRIPTION_PRICE_OPTIONS).toContain(1100)
    expect(SUBSCRIPTION_PRICE_OPTIONS).toContain(3000)
    expect(SUBSCRIPTION_PRICE_OPTIONS).toHaveLength(40)
    expect(isValidSubscriptionPrice(50)).toBe(true)
    expect(isValidSubscriptionPrice(1000)).toBe(true)
    expect(isValidSubscriptionPrice(1100)).toBe(true)
    expect(isValidSubscriptionPrice(3000)).toBe(true)
    expect(isValidSubscriptionPrice(0)).toBe(false)
    expect(isValidSubscriptionPrice(1050)).toBe(false)
    expect(isValidSubscriptionPrice(3100)).toBe(false)
  })
  it('表示', () => {
    expect(formatPrice(0)).toBe('無料')
    expect(formatPrice(500)).toBe('500円')
  })
})
