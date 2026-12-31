// 記事の拡張コンテンツ（行程・スポット・ポイント等）の型とヘルパー

export interface ItineraryDay {
  title: string
  detail: string
}

export interface Spot {
  name: string
  url: string
  note: string
  /** 前のスポットからの移動時間（目安。作者が修正した値もここに入る） */
  durationText?: string
  /** 前のスポットからの移動手段ラベル（徒歩/車/公共交通機関/自転車） */
  travelMode?: string
  lat?: number
  lng?: number
  visitedDate?: string
}

export interface PostContent {
  can_read: boolean
  body: string | null
  highlights: string[]
  itinerary: ItineraryDay[]
  spots: Spot[]
  image_urls: string[]
  total_cost: number | null
}

export const emptyPostContent: PostContent = {
  can_read: false,
  body: null,
  highlights: [],
  itinerary: [],
  spots: [],
  image_urls: [],
  total_cost: null,
}

/** RPCの戻り値（unknown）を安全にPostContentへ正規化する */
export function normalizePostContent(raw: unknown): PostContent {
  if (!raw || typeof raw !== 'object') return emptyPostContent
  const r = raw as Record<string, unknown>
  const strArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : []
  const itinerary: ItineraryDay[] = Array.isArray(r.itinerary)
    ? r.itinerary
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((x) => ({
          title: typeof x.title === 'string' ? x.title : '',
          detail: typeof x.detail === 'string' ? x.detail : '',
        }))
        .filter((x) => x.title.trim() !== '' || x.detail.trim() !== '')
    : []
  const spots: Spot[] = Array.isArray(r.spots)
    ? r.spots
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
        .map((x) => ({
          name: typeof x.name === 'string' ? x.name : '',
          url: typeof x.url === 'string' ? x.url : '',
          note: typeof x.note === 'string' ? x.note : '',
          durationText: typeof x.durationText === 'string' ? x.durationText : undefined,
          travelMode: typeof x.travelMode === 'string' ? x.travelMode : undefined,
          lat: typeof x.lat === 'number' ? x.lat : undefined,
          lng: typeof x.lng === 'number' ? x.lng : undefined,
          visitedDate: typeof x.visitedDate === 'string' ? x.visitedDate : undefined,
        }))
        .filter((x) => x.name.trim() !== '')
    : []
  return {
    can_read: r.can_read === true,
    body: typeof r.body === 'string' ? r.body : null,
    highlights: strArray(r.highlights),
    itinerary,
    spots,
    image_urls: strArray(r.image_urls),
    total_cost: typeof r.total_cost === 'number' ? r.total_cost : null,
  }
}

/** スポットのGoogleマップリンク（URL指定があればそれ、無ければ名前で検索） */
export function spotMapUrl(spot: Spot): string {
  if (/^https?:\/\//.test(spot.url.trim())) return spot.url.trim()
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.name)}`
}

/** APIキー不要の地図埋め込みURL */
export function mapEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`
}

/** スポットを巡るルートをGoogleマップで開くURL（2件以上で有効） */
export function routeMapUrl(spots: Spot[]): string | null {
  const names = spots.map((s) => s.name.trim()).filter(Boolean)
  if (names.length < 2) return null
  const destination = names[names.length - 1]
  const waypoints = names.slice(0, -1).join('|')
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&waypoints=${encodeURIComponent(waypoints)}`
}

/** "2026-02" → "2026年2月頃" */
export function formatYearMonth(value: string | null | undefined): string {
  if (!value) return ''
  const m = /^(\d{4})-(\d{2})$/.exec(value)
  if (!m) return value
  return `${m[1]}年${Number(m[2])}月頃`
}

export function formatNights(nights: number | null | undefined): string {
  if (nights == null) return ''
  if (nights === 0) return '日帰り'
  return `${nights}泊${nights + 1}日`
}
