import { CATEGORIES } from './constants'

/** トップページのカテゴリ値（例: 6_家族（子連れ））を表示名にする */
export function categoryLabel(value: string): string {
  return value.replace(/^\d+_/, '')
}

export const PRESET_CATEGORIES = CATEGORIES

export function isValidScore(score: number): boolean {
  return score >= 0 && score <= 5 && Number.isInteger(score * 2)
}

export function formatRating(avg?: number | null, count?: number | null): string | null {
  if (!count || avg == null) return null
  return `★ ${Number(avg).toFixed(1)}（${count}件）`
}

/** 自由入力カテゴリを整える（重複・空・長すぎを除く） */
export function normalizeCategories(values: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    const trimmed = value.trim().slice(0, 30)
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
  }
  return result.slice(0, 10)
}
