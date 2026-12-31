import {
  PRICE_OPTIONS,
  isValidPrice,
  isPurchasablePrice,
  formatPrice,
  SUBSCRIPTION_PRICE_OPTIONS,
  isValidSubscriptionPrice,
  isSubscribablePrice,
  PREMIUM_MEMBERSHIP_PRICE,
} from './price'

describe('price', () => {
  it('個別記事の選択肢は0から500まで50円単位', () => {
    expect(PRICE_OPTIONS[0]).toBe(0)
    expect(PRICE_OPTIONS[PRICE_OPTIONS.length - 1]).toBe(500)
    expect(PRICE_OPTIONS).toHaveLength(11)
  })
  it('個別記事のバリデーション', () => {
    expect(isValidPrice(0)).toBe(true)
    expect(isValidPrice(500)).toBe(true)
    expect(isValidPrice(550)).toBe(false)
    expect(isValidPrice(30)).toBe(false)
    expect(isValidPrice(-50)).toBe(false)
  })
  it('改定前の記事（最大1000円）は購入できる', () => {
    expect(isPurchasablePrice(1000)).toBe(true)
    expect(isPurchasablePrice(0)).toBe(false)
    expect(isPurchasablePrice(1050)).toBe(false)
  })
  it('作者サブスクは100〜1000円が50円刻み', () => {
    expect(SUBSCRIPTION_PRICE_OPTIONS[0]).toBe(100)
    expect(SUBSCRIPTION_PRICE_OPTIONS[SUBSCRIPTION_PRICE_OPTIONS.length - 1]).toBe(1000)
    expect(SUBSCRIPTION_PRICE_OPTIONS).toHaveLength(19)
    expect(isValidSubscriptionPrice(100)).toBe(true)
    expect(isValidSubscriptionPrice(1000)).toBe(true)
    expect(isValidSubscriptionPrice(50)).toBe(false)
    expect(isValidSubscriptionPrice(1100)).toBe(false)
    expect(isValidSubscriptionPrice(0)).toBe(false)
  })
  it('改定前に設定された月額は購読を受け付ける', () => {
    expect(isSubscribablePrice(50)).toBe(true)
    expect(isSubscribablePrice(3000)).toBe(true)
    expect(isSubscribablePrice(3100)).toBe(false)
  })
  it('有料会員は月額1980円', () => {
    expect(PREMIUM_MEMBERSHIP_PRICE).toBe(1980)
  })
  it('表示', () => {
    expect(formatPrice(0)).toBe('無料')
    expect(formatPrice(500)).toBe('500円')
  })
})
