import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ProfileEditor from './ProfileEditor'

const upsert = jest.fn()

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({ upsert }),
    storage: { from: () => ({ upload: jest.fn(), getPublicUrl: jest.fn() }) },
  }),
}))

describe('ProfileEditor', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    upsert.mockResolvedValue({ error: null })
  })

  it('表示名と自己紹介をprofilesへuser_idキーで保存する', async () => {
    render(
      <ProfileEditor
        userId="user-1"
        displayName="旧名前"
        bio=""
        email="user@example.com"
        avatarUrl=""
      />,
    )
    fireEvent.change(screen.getByLabelText('表示名'), { target: { value: '旅する夫婦' } })
    fireEvent.change(screen.getByLabelText('自己紹介'), {
      target: { value: '子連れ旅の記録を書いています。' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'プロフィールを保存' }))

    await waitFor(() => expect(upsert).toHaveBeenCalled())
    expect(upsert.mock.calls[0][0]).toMatchObject({
      user_id: 'user-1',
      display_name: '旅する夫婦',
      bio: '子連れ旅の記録を書いています。',
    })
    expect(upsert.mock.calls[0][1]).toEqual({ onConflict: 'user_id' })
    expect(screen.getByText('他のユーザーにはこう表示されます')).toBeInTheDocument()
  })
})
