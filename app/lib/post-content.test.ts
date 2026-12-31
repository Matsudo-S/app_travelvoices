import {
  formatNights,
  formatYearMonth,
  mapEmbedUrl,
  normalizePostContent,
  routeMapUrl,
  spotMapUrl,
} from './post-content'

describe('post-content', () => {
  it('RPC戻り値を正規化し、不正な要素を落とす', () => {
    const c = normalizePostContent({
      can_read: true,
      body: '本文',
      highlights: ['a', '', 3],
      itinerary: [{ title: '1日目', detail: '移動' }, { title: '', detail: '' }, 'x'],
      spots: [{ name: '川平湾', url: '', note: '朝がおすすめ' }, { name: '' }],
      image_urls: ['https://example.com/a.jpg'],
      total_cost: 120000,
    })
    expect(c.can_read).toBe(true)
    expect(c.highlights).toEqual(['a'])
    expect(c.itinerary).toHaveLength(1)
    expect(c.spots).toHaveLength(1)
    expect(c.total_cost).toBe(120000)
  })

  it('nullや不正値は空コンテンツになる', () => {
    expect(normalizePostContent(null).can_read).toBe(false)
    expect(normalizePostContent('x').spots).toEqual([])
  })

  it('スポットの地図リンクはURL優先、無ければ名前検索', () => {
    expect(spotMapUrl({ name: '川平湾', url: 'https://maps.app.goo.gl/abc', note: '' }))
      .toBe('https://maps.app.goo.gl/abc')
    expect(spotMapUrl({ name: '川平湾', url: '', note: '' }))
      .toContain(encodeURIComponent('川平湾'))
  })

  it('埋め込みとルートURLを作る', () => {
    expect(mapEmbedUrl('石垣島')).toContain('output=embed')
    expect(routeMapUrl([{ name: 'A', url: '', note: '' }])).toBeNull()
    const route = routeMapUrl([
      { name: 'A', url: '', note: '' },
      { name: 'B', url: '', note: '' },
    ])
    expect(route).toContain('destination=B')
    expect(route).toContain('waypoints=A')
  })

  it('時期と泊数を表示用に整える', () => {
    expect(formatYearMonth('2026-02')).toBe('2026年2月頃')
    expect(formatYearMonth(null)).toBe('')
    expect(formatNights(0)).toBe('日帰り')
    expect(formatNights(3)).toBe('3泊4日')
    expect(formatNights(null)).toBe('')
  })
})
