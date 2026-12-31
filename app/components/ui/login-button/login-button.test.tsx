import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import LoginButton from './LoginButton'

const signInWithOAuth = jest.fn()
const signInWithOtp = jest.fn()

jest.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { signInWithOAuth, signInWithOtp },
  }),
}))

describe('LoginButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    signInWithOAuth.mockResolvedValue({ error: null })
    signInWithOtp.mockResolvedValue({ error: null })
  })

  it('Googleとメールだけを表示し、GitHubを表示しない', () => {
    render(<LoginButton />)
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))

    expect(screen.getByText('Googleでログイン')).toBeInTheDocument()
    expect(screen.getByLabelText(/メールアドレスでログイン/)).toBeInTheDocument()
    expect(screen.queryByText(/GitHub/)).not.toBeInTheDocument()
  })

  it('メールアドレスへワンタイムリンクを送る', async () => {
    render(<LoginButton />)
    fireEvent.click(screen.getByRole('button', { name: 'ログイン' }))
    fireEvent.change(screen.getByLabelText(/メールアドレスでログイン/), {
      target: { value: 'User@Example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ログインリンクを送る' }))

    await waitFor(() => expect(signInWithOtp).toHaveBeenCalled())
    expect(signInWithOtp.mock.calls[0][0]).toMatchObject({
      email: 'user@example.com',
      options: {
        shouldCreateUser: true,
        // SupabaseのRedirect URLsと完全一致させるためクエリなし
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    expect(await screen.findByText('ログインリンクを送信しました')).toBeInTheDocument()
  })
})
