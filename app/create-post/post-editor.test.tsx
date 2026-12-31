import { fireEvent, render, screen } from '@testing-library/react'
import PostEditor from './PostEditor'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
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
    expect(screen.getByText('本文を書くと、ここに表示のイメージが出ます。')).toBeInTheDocument()

    fireEvent.change(textarea, { target: { value: '## 川平湾\nきれいでした' } })
    expect(screen.getByRole('heading', { name: '川平湾' })).toBeInTheDocument()
    expect(screen.getByText('きれいでした')).toBeInTheDocument()
  })
})
