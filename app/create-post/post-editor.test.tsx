import { fireEvent, render, screen } from '@testing-library/react'
import PostEditor from './PostEditor'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('./components/route-map/RouteMapSection', () => ({
  __esModule: true,
  default: ({ onChange }: { onChange?: (l: unknown[], s: unknown[], d: unknown[]) => void }) => (
    <button type="button" onClick={() => onChange?.(
      [
        { id: 'a', name: '川平湾', lat: 24.45, lng: 124.14, address: '', visitedDate: '2026-02-19' },
        { id: 'b', name: '石垣市街地', lat: 24.34, lng: 124.16, address: '', visitedDate: '2026-02-19' },
      ],
      [{ fromLocationId: 'a', toLocationId: 'b', travelMode: 'DRIVING' }],
      [{ fromLocationId: 'a', toLocationId: 'b', durationText: '約25分' }],
    )}>訪問履歴を記録する（テスト）</button>
  ),
}))

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } } }) },
    from: () => ({ insert: jest.fn() }),
    storage: { from: () => ({ upload: jest.fn(), getPublicUrl: jest.fn() }) },
  }),
}))

describe('PostEditor', () => {
  it('切替なしで本文プレビューが常時表示され、入力と同時に更新される', async () => {
    render(<PostEditor />)
    const textarea = await screen.findByLabelText('本文')
    // 書く／プレビューのタブ切替は無い
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.getByLabelText('本文プレビュー')).toBeInTheDocument()
    // 未入力時は見出し付きの例文がプレビューに出ている（「プレビュー」の見出し文字は無い）
    expect(screen.queryByText('プレビュー')).not.toBeInTheDocument()
    expect(screen.getByText('（例）石垣島の旅')).toBeInTheDocument()
    expect(screen.getByText('午前中は川平湾へ')).toBeInTheDocument()

    fireEvent.change(textarea, { target: { value: '## 川平湾\nきれいでした' } })
    expect(screen.queryByText('（例）石垣島の旅')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '川平湾' })).toBeInTheDocument()
    expect(screen.getByText('きれいでした')).toBeInTheDocument()
  })
})

describe('PostEditor 訪問履歴と本文', () => {
  it('本文欄が訪問履歴より前にあり、移動時間（目安）を修正できる', async () => {
    render(<PostEditor />)
    const body = await screen.findByLabelText('本文')
    const visit = screen.getByText('訪問履歴・行ったスポット（Googleマップ）')
    expect(body.compareDocumentPosition(visit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '訪問履歴を記録する（テスト）' }))
    const duration = await screen.findByLabelText('石垣市街地への移動時間')
    expect(duration).toHaveValue('約25分')
    fireEvent.change(duration, { target: { value: '車で約40分（渋滞）' } })
    expect(duration).toHaveValue('車で約40分（渋滞）')
  })
})

describe('PostEditor 行程Markdown', () => {
  it('行程の内容もMarkdownで書けてプレビューが同時に更新される', async () => {
    render(<PostEditor />)
    const detail = await screen.findByLabelText('1日目の行程の内容')
    expect(screen.getByLabelText('1日目の行程プレビュー')).toBeInTheDocument()
    expect(screen.getByText('（例）1日目の動き')).toBeInTheDocument()
    fireEvent.change(detail, { target: { value: '## 午前\n- 川平湾\n- 市街地' } })
    expect(screen.queryByText('（例）1日目の動き')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '午前' })).toBeInTheDocument()
    expect(screen.getByText('川平湾')).toBeInTheDocument()
  })
})
