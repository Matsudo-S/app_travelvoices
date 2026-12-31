import { PRICE_OPTIONS, isValidPrice, formatPrice } from './price'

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
  it('表示', () => {
    expect(formatPrice(0)).toBe('無料')
    expect(formatPrice(500)).toBe('500円')
  })
})
