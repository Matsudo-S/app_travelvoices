import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ProfileEditor from './ProfileEditor'

const update = jest.fn()
const insert = jest.fn()

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({ update, insert }),
    storage: { from: () => ({ upload: jest.fn(), getPublicUrl: jest.fn() }) },
  }),
}))

describe('ProfileEditor', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    update.mockReturnValue({ eq: () => ({ select: () => Promise.resolve({ data: [{ user_id: 'user-1' }], error: null }) }) })
    insert.mockResolvedValue({ error: null })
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

    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][0]).toMatchObject({
      display_name: '旅する夫婦',
      bio: '子連れ旅の記録を書いています。',
    })
    expect(insert).not.toHaveBeenCalled()
    expect(screen.getByText('他のユーザーにはこう表示されます')).toBeInTheDocument()
  })
})
