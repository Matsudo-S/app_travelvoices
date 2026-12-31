import { categoryLabel, formatRating, isValidScore, normalizeCategories } from './categories'

describe('categories', () => {
  it('カテゴリ値から表示名を取り出す', () => {
    expect(categoryLabel('6_家族（子連れ）')).toBe('家族（子連れ）')
    expect(categoryLabel('温泉')).toBe('温泉')
  })
  it('評価は0〜5の0.5刻みだけ有効', () => {
    expect(isValidScore(0)).toBe(true)
    expect(isValidScore(4.5)).toBe(true)
    expect(isValidScore(5)).toBe(true)
    expect(isValidScore(4.3)).toBe(false)
    expect(isValidScore(5.5)).toBe(false)
    expect(isValidScore(-0.5)).toBe(false)
  })
  it('評価表示', () => {
    expect(formatRating(4.25, 3)).toBe('★ 4.3（3件）')
    expect(formatRating(null, 0)).toBeNull()
  })
  it('カテゴリを整える', () => {
    expect(normalizeCategories([' 温泉 ', '温泉', '', 'グルメ'])).toEqual(['温泉', 'グルメ'])
  })
})
